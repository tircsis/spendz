import type { Locale, PaymentMethod } from '../types/finance';

export interface ParsedReceipt {
  amount: number | null;
  date: string | null; // YYYY-MM-DD
  categoryId: string;
  note: string;
  rawText: string;
  matchedRule?: string;
  paymentMethod?: PaymentMethod;
  isBillDueDate?: boolean;
  confidence?: 'high' | 'medium' | 'low';
}

export const SAMPLE_RECEIPTS = {
  market: `SUPERMERCADO BOA COMPRA LTDA
CNPJ: 12.345.678/0001-90
CUPOM FISCAL ELETRONICO - NFC-e
DATA: 20/12/2026  14:32
001 ARROZ 5KG             28,90
002 FEIJAO CARIOCA 1KG     8,50
003 LEITE INTEGRAL 4UN    21,60
004 FRUTAS E VERDURAS     46,40
005 CAFE TORRADO 500G     19,90
SUBTOTAL                 125,30
DESCONTO                   4,00
VALOR A PAGAR R$         121,30
PAGAMENTO: CARTAO DEBITO`,

  bill: `ENEL DISTRIBUICAO SAO PAULO
CONTA DE ENERGIA ELETRICA - kWh
REFERENCIA: 12/2026
VENCIMENTO: 22/12/2026
CONSUMO (kWh): 248
VALOR TOTAL A PAGAR R$ 196,45
CODIGO DE BARRAS: 83640000001 9 96450048100 0`,
} as const;

const MONTH_NAME_MAP: Record<string, number> = {
  jan: 1,
  fev: 2,
  feb: 2,
  mar: 3,
  abr: 4,
  apr: 4,
  mai: 5,
  may: 5,
  jun: 6,
  jul: 7,
  ago: 8,
  aug: 8,
  set: 9,
  sep: 9,
  out: 10,
  oct: 10,
  nov: 11,
  dez: 12,
  dec: 12,
};

function parseNumericToken(token: string): number | null {
  const fixed = token
    .replace(/[Oo]/g, '0')
    .replace(/[Il|]/g, '1')
    .replace(/\s+/g, '');
  const cleaned = fixed.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return null;

  let normalized = cleaned;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');

  if (lastComma > -1 && lastDot > -1) {
    if (lastComma > lastDot) {
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (lastComma > -1) {
    const decimals = cleaned.length - lastComma - 1;
    if (decimals === 2 || decimals === 1) {
      normalized = cleaned.replace(',', '.');
    } else {
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (lastDot > -1) {
    const decimals = cleaned.length - lastDot - 1;
    if (decimals === 3) {
      normalized = cleaned.replace(/\./g, '');
    }
  }

  const num = Number(normalized);
  if (!Number.isFinite(num) || num <= 0 || num >= 1_000_000) return null;
  return Math.round(num * 100) / 100;
}

function normalizeMoneyLine(line: string): string {
  return line
    .replace(/\*+/g, ' ')
    .replace(/\bR\s*[S$5§]\s*/gi, 'R$ ')
    .replace(/(^|[\s*])\$(?=\s*\d)/g, '$1R$ ')
    .replace(/(\d[Oo]?)\s*([.,])\s*([0-9Oo]{2})\b/g, '$1$2$3');
}

function decodeBrazilianBarcode(rawText: string): {
  amount: number | null;
  utilityHint?: 'water' | 'electricity' | 'internet';
} {
  const convMatch = rawText.match(
    /\b(8\d{10})[-\s.]?\d?\s+(\d{11})[-\s.]?\d?\s+(\d{11})[-\s.]?\d?\s+(\d{11})[-\s.]?\d?\b/
  );
  if (convMatch) {
    const digits44 = convMatch[1] + convMatch[2] + convMatch[3] + convMatch[4];
    const seg = digits44.slice(0, 2);
    const idValor = digits44[2];
    const utilityHint =
      seg === '82'
        ? 'water'
        : seg === '83'
        ? 'electricity'
        : seg === '84'
        ? 'internet'
        : undefined;
    if (idValor === '6' || idValor === '8') {
      const cents = Number(digits44.slice(4, 15));
      if (Number.isFinite(cents) && cents > 0 && cents < 100_000_000) {
        return { amount: Math.round(cents) / 100, utilityHint };
      }
    }
    return { amount: null, utilityHint };
  }

  const boletoDigits = rawText.replace(/[^\d\s]/g, ' ');
  const bMatch = boletoDigits.match(
    /\b\d{5}\s*\d{5}\s+\d{5}\s*\d{6}\s+\d{5}\s*\d{6}\s+\d\s+(\d{14})\b/
  );
  if (bMatch) {
    const cents = Number(bMatch[1].slice(4, 14));
    if (Number.isFinite(cents) && cents > 0 && cents < 100_000_000) {
      return { amount: Math.round(cents) / 100 };
    }
  }

  return { amount: null };
}

const EXCLUDE_LINE_REGEX =
  /tributo|imposto|ibpt|federal|estadual|municipal|aliquota|troco|desconto|juros|multa|acrescimo|qtd|qtde|itens|base\s*calc|icms|\bpis\b|cofins|tarifa|unit|preco|debitos?\s*que|corte|saldo\s*atual|retenc|irpj|csll|contrib|custeio/i;

const MONEY_TOKEN_REGEX = /(?:R\$\s*)?([\dOoIl]{1,3}(?:[.,][\dOoIl]{3})*[.,][\dOoIl]{2})(?!\d)/g;

/**
 * Extracts monetary values from a normalized line, including OCR-glitch forms:
 * - Standard decimal: 129,22 / 1.234,56 / 18.37
 * - Dropped comma right after R$: "R$ 33498" -> 334.98 (only when allowDroppedComma is true)
 * - Space between reais and 2-digit centavos after R$: "R$ 108 86" -> 108.86
 */
function extractMoneyFromLine(
  line: string,
  preferLast = true,
  allowDroppedComma = false
): number | null {
  const norm = normalizeMoneyLine(line);
  const results: number[] = [];

  for (const m of norm.matchAll(MONEY_TOKEN_REGEX)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    const after = norm.slice(end, end + 6).toLowerCase();
    const before = norm.slice(Math.max(0, start - 5), start).toLowerCase();
    if (/^\s*(kg|kwh|%|m3|ml|lt|un|g\b|x\b)/.test(after)) continue;
    if (/(\d{2}\.\d{3}|\d{3}\/\d{4})/.test(before + m[0] + after)) continue;
    const val = parseNumericToken(m[1]);
    if (val !== null) results.push(val);
  }

  // Space-separated centavos right after R$ (e.g. "R$ 108 86" or "R$ 1 122 54")
  if (results.length === 0 && allowDroppedComma) {
    const spaced = norm.match(/R\$\s*(?:\d\s+)?(\d{1,4})\s+(\d{2})\b/i);
    if (spaced) {
      const val = Number(`${spaced[1]}.${spaced[2]}`);
      if (Number.isFinite(val) && val > 0 && val < 50_000) {
        results.push(Math.round(val * 100) / 100);
      }
    }
  }

  // Missing comma inside "R$ 33498" (4 to 6 digits right after R$ or payable total label)
  if (results.length === 0 && allowDroppedComma) {
    const glued = norm.match(/R\$\s*(\d{4,6})\b(?!\s*[-/])/i);
    if (glued) {
      const rawDigits = glued[1];
      // Avoid 4-digit years like 2026
      if (!/^20[23]\d$/.test(rawDigits)) {
        const val = Number(rawDigits) / 100;
        if (Number.isFinite(val) && val > 0 && val < 50_000) {
          results.push(Math.round(val * 100) / 100);
        }
      }
    }
  }

  if (results.length === 0) return null;
  return preferLast ? results[results.length - 1] : results[0];
}

function isExcludedLine(line: string): boolean {
  const plain = line.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return EXCLUDE_LINE_REGEX.test(plain);
}

interface ScoredCandidate {
  amount: number;
  score: number;
  lineIndex: number;
  label: string;
}

function extractAmount(
  rawText: string,
  barcodeAmount: number | null
): { amount: number | null; confidence: 'high' | 'medium' | 'low' } {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const candidates: ScoredCandidate[] = [];

  const pushCandidate = (amount: number, score: number, lineIndex: number, label: string) => {
    if (amount <= 0 || amount >= 500_000) return;
    candidates.push({ amount, score, lineIndex, label });
  };

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i];
    const norm = normalizeMoneyLine(rawLine);
    const plain = norm
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (isExcludedLine(norm)) continue;

    // Tier 1 (100): Explicit payable total ("VALOR A PAGAR", "TOTAL A PAGAR", etc.)
    if (
      /(?:valor\s+(?:total\s+)?a\s+pagar|total\s+a\s+pagar|total\s+pagar|amount\s+due|total\s+due)/.test(
        plain
      )
    ) {
      const same = extractMoneyFromLine(norm, true, true);
      if (same !== null) {
        pushCandidate(same, 100, i, 'payable_same');
      } else {
        let foundNext = false;
        for (let off = 1; off <= 3 && i + off < lines.length; off += 1) {
          const nextLine = lines[i + off];
          if (isExcludedLine(nextLine)) continue;
          const nextVal = extractMoneyFromLine(nextLine, true, true);
          if (nextVal !== null) {
            pushCandidate(nextVal, 99, i + off, 'payable_next');
            foundNext = true;
            break;
          }
        }
        if (!foundNext && i - 1 >= 0 && !isExcludedLine(lines[i - 1])) {
          const prevVal = extractMoneyFromLine(lines[i - 1], true, true);
          if (prevVal !== null) {
            pushCandidate(prevVal, 98, i - 1, 'payable_prev');
          }
        }
      }
      continue;
    }

    // Tier 2 (92): "VALOR TOTAL", "TOTAL GERAL", "GRAND TOTAL", or standalone "TOTAL:"
    if (
      !/sub\s*t[ou]t/.test(plain) &&
      /(?:valor\s+total|total\s+geral|grand\s+total|^\s*total\b|\btotal\s*[:\-]?\s*r\$|\btotal\s+[\dOo])/.test(
        plain
      )
    ) {
      const same = extractMoneyFromLine(norm, true, true);
      if (same !== null) {
        pushCandidate(same, 92, i, 'total_same');
      } else {
        let foundNext = false;
        for (let off = 1; off <= 2 && i + off < lines.length; off += 1) {
          const nextLine = lines[i + off];
          if (isExcludedLine(nextLine)) continue;
          const nextVal = extractMoneyFromLine(nextLine, true, true);
          if (nextVal !== null) {
            pushCandidate(nextVal, 91, i + off, 'total_next');
            foundNext = true;
            break;
          }
        }
        if (!foundNext && i - 1 >= 0 && !isExcludedLine(lines[i - 1])) {
          const prevVal = extractMoneyFromLine(lines[i - 1], true, true);
          if (prevVal !== null) {
            pushCandidate(prevVal, 90, i - 1, 'total_prev');
          }
        }
      }
      continue;
    }

    // Tier 3 (88): "VALOR PAGO"
    if (/valor\s+pago/.test(plain)) {
      const same = extractMoneyFromLine(norm, true, true);
      if (same !== null) {
        pushCandidate(same, 88, i, 'paid_same');
      } else if (i + 1 < lines.length && !isExcludedLine(lines[i + 1])) {
        const nextVal = extractMoneyFromLine(lines[i + 1], true, true);
        if (nextVal !== null) {
          pushCandidate(nextVal, 87, i + 1, 'paid_next');
        }
      }
      continue;
    }

    // Tier 4 (84): Explicit "VALOR:" / "VALOR R$"
    if (/(?:^\s*\|?\s*valor\s*[:\-]|\bvalor\s*:\s*r?\$|\bvalor\s+cobrado)/.test(plain)) {
      const same = extractMoneyFromLine(norm, true, true);
      if (same !== null) {
        pushCandidate(same, 84, i, 'valor_same');
      } else if (i + 1 < lines.length && !isExcludedLine(lines[i + 1])) {
        const nextVal = extractMoneyFromLine(lines[i + 1], true, true);
        if (nextVal !== null) {
          pushCandidate(nextVal, 82, i + 1, 'valor_next');
        }
      }
      continue;
    }

    // Tier 4.5 (78): "SUBTOTAL" fallback when Valor Total was obscured/damaged (handles OCR "Subtuta")
    if (/sub\s*t[ou]t/.test(plain)) {
      const same = extractMoneyFromLine(norm, true, true);
      if (same !== null) {
        pushCandidate(same, 78, i, 'subtotal_same');
      } else {
        let foundNext = false;
        for (let off = 1; off <= 3 && i + off < lines.length; off += 1) {
          const nextLine = lines[i + off];
          if (isExcludedLine(nextLine)) continue;
          const nextVal = extractMoneyFromLine(nextLine, true, true);
          if (nextVal !== null) {
            pushCandidate(nextVal, 77, i + off, 'subtotal_next');
            foundNext = true;
            break;
          }
        }
        if (!foundNext && i - 1 >= 0 && !isExcludedLine(lines[i - 1])) {
          const prevVal = extractMoneyFromLine(lines[i - 1], true, true);
          if (prevVal !== null) {
            pushCandidate(prevVal, 76, i - 1, 'subtotal_prev');
          }
        }
      }
      continue;
    }

    // Tier 5 (65): Standalone R$ XX,XX line
    if (/r\$/.test(plain) && !/\b(compras|servico|servi[cç]o)\b/.test(plain)) {
      const val = extractMoneyFromLine(norm, true, true);
      if (val !== null) {
        pushCandidate(val, 65, i, 'standalone_rs');
      }
    }
  }

  if (barcodeAmount !== null) {
    return { amount: barcodeAmount, confidence: 'high' };
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.amount !== a.amount) return b.amount - a.amount;
      return a.lineIndex - b.lineIndex;
    });
    const best = candidates[0];
    return {
      amount: best.amount,
      confidence: best.score >= 84 ? 'high' : best.score >= 76 ? 'medium' : 'low',
    };
  }

  let maxVal: number | null = null;
  for (const line of lines) {
    if (isExcludedLine(line)) continue;
    if (/cnpj|cpf|chave\s+de\s+acesso|protocolo|fone|tel|cep|codigo\s+de\s+barras/i.test(line)) {
      continue;
    }
    const val = extractMoneyFromLine(line, true, false);
    if (val !== null && val < 50_000 && (maxVal === null || val > maxVal)) {
      maxVal = val;
    }
  }
  return { amount: maxVal, confidence: 'low' };
}

function buildValidDate(y: number, m: number, d: number): string | null {
  const fullYear = y < 100 ? y + 2000 : y;
  if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && fullYear >= 2020 && fullYear <= 2035) {
    return `${fullYear}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  return null;
}

function findDateInLine(line: string): string | null {
  const iso = line.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (iso) {
    const d = buildValidDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
    if (d) return d;
  }

  const monMatch = line.match(/\b(\d{1,2})[/.\-\s]+([A-Za-z]{3})[/.\-\s]+(20\d{2}|\d{2})\b/i);
  if (monMatch) {
    const mon = MONTH_NAME_MAP[monMatch[2].toLowerCase()];
    if (mon) {
      const d = buildValidDate(Number(monMatch[3]), mon, Number(monMatch[1]));
      if (d) return d;
    }
  }

  const brMatch = line.match(/\b(\d{2})[/.-](\d{2})[/.-](20\d{2}|\d{2})\b/);
  if (brMatch) {
    const d = buildValidDate(Number(brMatch[3]), Number(brMatch[2]), Number(brMatch[1]));
    if (d) return d;
  }

  return null;
}

function extractDate(rawText: string): { date: string | null; isBillDueDate: boolean } {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/vencimento|\bdue\b/i.test(line)) {
      const found = findDateInLine(line);
      if (found) return { date: found, isBillDueDate: true };
      if (i + 1 < lines.length) {
        const nextFound = findDateInLine(lines[i + 1]);
        if (nextFound) return { date: nextFound, isBillDueDate: true };
      }
    }
  }

  for (const line of lines) {
    if (/data|emiss[aã]o|\bdate\b/i.test(line) && !/nascimento|corte/i.test(line)) {
      const found = findDateInLine(line);
      if (found) return { date: found, isBillDueDate: false };
    }
  }

  for (const line of lines) {
    if (/corte|refer[eê]ncia/i.test(line)) continue;
    const found = findDateInLine(line);
    if (found) return { date: found, isBillDueDate: false };
  }

  return { date: null, isBillDueDate: false };
}

function detectPaymentMethod(normalizedLower: string): PaymentMethod | undefined {
  if (/\bpix\b/.test(normalizedLower)) return 'pix';
  if (/cartao\s+de\s+credito|credito\s+a\s+vista|\bcredito\b|\bcredit\b/.test(normalizedLower)) {
    return 'credit';
  }
  if (/cartao\s+de\s+debito|debito\s+visa|debito\s+master|\bdebito\b|\bdebit\b/.test(normalizedLower)) {
    return 'debit';
  }
  if (/\bdinheiro\b|\bespecie\b|\bcash\b/.test(normalizedLower)) return 'cash';
  return undefined;
}

interface DetectionRule {
  patterns: RegExp[];
  categoryId: string;
  forcedNotePt?: string;
  forcedNoteEn?: string;
  ruleName: string;
}

const DETECTION_RULES: DetectionRule[] = [
  {
    patterns: [
      /\benel\b/,
      /\bcpfl\b/,
      /\bcemig\b/,
      /\bcopel\b/,
      /\bcelesc\b/,
      /energia\s+eletrica/,
      /unidade\s+consumidora/,
      /iluminacao\s+publica/,
      /\bkwh\b/,
      /conta\s+de\s+luz/,
      /\blight\s+servicos\b/,
    ],
    categoryId: 'housing',
    forcedNotePt: 'Luz',
    forcedNoteEn: 'Electricity',
    ruleName: 'electricity',
  },
  {
    patterns: [
      /\bsabesp\b/,
      /\bcopasa\b/,
      /\bsanepar\b/,
      /\bcaesb\b/,
      /\bhidrometro\b/,
      /recursos\s+hidricos/,
      /qualidade\s+da\s+agua/,
      /conta\s+de\s+agua/,
      /\besgoto\b/,
      /\bsaneamento\b/,
    ],
    categoryId: 'housing',
    forcedNotePt: 'Água',
    forcedNoteEn: 'Water',
    ruleName: 'water',
  },
  {
    patterns: [
      /\bvivo\s+fibra\b/,
      /\bclaro\s+(?:net|fibra|residencial)\b/,
      /\boi\s+fibra\b/,
      /\bbanda\s+larga\b/,
      /\binternet\b/,
      /\btim\s+live\b/,
    ],
    categoryId: 'housing',
    forcedNotePt: 'Internet',
    forcedNoteEn: 'Internet',
    ruleName: 'internet',
  },
  {
    patterns: [/\bconsorcio\b/],
    categoryId: 'housing',
    forcedNotePt: 'Consórcio',
    forcedNoteEn: 'Consortium',
    ruleName: 'consortium',
  },
  {
    patterns: [/\bmensalidade\b/, /\bescola\b/, /\bcolegio\b/, /\bfaculdade\b/, /\buniversidade\b/, /\btuition\b/],
    categoryId: 'health',
    forcedNotePt: 'Mensalidade',
    forcedNoteEn: 'Tuition',
    ruleName: 'tuition',
  },
  {
    patterns: [
      /supermercados?\s+bh/,
      /\bsupermercado\b/,
      /\batacadao\b/,
      /\bassai\b/,
      /\bcarrefour\b/,
      /pao\s+de\s+acucar/,
      /\bmercado\b/,
      /\bhortifruti\b/,
      /\bpadaria\b/,
      /\bacougue\b/,
      /\bgrocery\b/,
      /\bsupermarket\b/,
    ],
    categoryId: 'groceries',
    ruleName: 'groceries',
  },
  {
    patterns: [
      /previa\s+da\s+mesa/,
      /self\s*service/,
      /\brestaurantes?\b/,
      /\blanchonete\b/,
      /\bifood\b/,
      /\bcafe\b/,
      /\bstarbucks\b/,
      /\bburger\b/,
      /\bpizza\b/,
      /\bdelivery\b/,
      /\bpadoca\b/,
      /\bbolinh/,
      /\bstella\b/,
      /\brestaurant\b/,
      /\bcoffee\b/,
    ],
    categoryId: 'dining',
    ruleName: 'dining',
  },
  {
    patterns: [
      /\bposto\b/,
      /\bcombustivel\b/,
      /\bgasolina\b/,
      /\betanol\b/,
      /\buber\b/,
      /\bestacionamento\b/,
      /\bpedagio\b/,
      /\bparking\b/,
      /\bfuel\b/,
    ],
    categoryId: 'transport',
    ruleName: 'transport',
  },
  {
    patterns: [
      /\bdrogasil\b/,
      /droga\s+raia/,
      /\bfarmacia\b/,
      /\bdrogaria\b/,
      /pague\s+menos/,
      /\bclinica\b/,
      /\blaboratorio\b/,
      /\bpharmacy\b/,
    ],
    categoryId: 'health',
    ruleName: 'health',
  },
  {
    patterns: [/\bloterias\b/, /caixa\s+economica/],
    categoryId: 'other',
    forcedNotePt: 'Caixa / Lotérica',
    forcedNoteEn: 'Caixa / Lottery',
    ruleName: 'lottery',
  },
  {
    patterns: [/\bcinema\b/, /\bingresso\b/, /\bshopping\b/, /\blivraria\b/, /\bmovie\b/, /\btheater\b/],
    categoryId: 'leisure',
    ruleName: 'leisure',
  },
];

function extractMerchantHeader(rawText: string): string {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 3 && l.length <= 42);

  const skipHeaderRegex =
    /cnpj|cpf|cupom|nfc-?e|data|referencia|vencimento|codigo|documento|mercado\s*pago|via\s*cliente|via\s*do\s*cliente|pagbank|sipag|operacao|terminal|aprovado|hora\s*df|solucoes\s*integradas|qtd\.?|qtde|utde|forma\s+de\s+pagamento|valor\s+pago|troco|subtotal/i;

  for (const line of lines.slice(0, 8)) {
    const plain = line.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (skipHeaderRegex.test(plain)) continue;
    // Skip noisy OCR garbage lines with multiple 1-letter tokens
    const singleLetters = (plain.match(/\b[A-Za-z]\b/g) ?? []).length;
    if (singleLetters >= 2) continue;
    const letters = (line.match(/[A-Za-zÀ-ÿ]/g) ?? []).length;
    if (letters >= 4 && letters / line.length >= 0.65) {
      const cleaned = line
        .replace(/\b(LTDA|S\.?A\.?|ME|EPP|EIRELI|COM\.?\s*DE\s*ALIMENTOS)\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleaned.length >= 4) {
        return cleaned
          .toLowerCase()
          .replace(/(^|\s)\S/g, (ch) => ch.toUpperCase());
      }
    }
  }
  return '';
}

export function mergeParsedReceipts(
  primary: ParsedReceipt,
  fallback: ParsedReceipt
): ParsedReceipt {
  const useFallbackCat = primary.categoryId === 'other' && fallback.categoryId !== 'other';
  return {
    amount: primary.amount,
    confidence: primary.confidence,
    rawText: primary.rawText || fallback.rawText,
    date: primary.date ?? fallback.date,
    isBillDueDate: primary.date ? primary.isBillDueDate : fallback.isBillDueDate,
    paymentMethod: primary.paymentMethod ?? fallback.paymentMethod,
    categoryId: useFallbackCat ? fallback.categoryId : primary.categoryId,
    matchedRule: primary.matchedRule ?? fallback.matchedRule,
    note: primary.note || fallback.note,
  };
}

export function parseReceiptText(rawText: string, locale: Locale): ParsedReceipt {
  const normalizedLower = rawText
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const barcode = decodeBrazilianBarcode(rawText);
  const amountResult = extractAmount(rawText, barcode.amount);
  const dateResult = extractDate(rawText);
  const paymentMethod = detectPaymentMethod(normalizedLower);
  const merchant = extractMerchantHeader(rawText);

  let categoryId = 'other';
  let note = merchant;
  let matchedRule: string | undefined;

  if (barcode.utilityHint === 'water') {
    categoryId = 'housing';
    note = locale === 'pt-BR' ? 'Água' : 'Water';
    matchedRule = 'water';
  } else if (barcode.utilityHint === 'electricity') {
    categoryId = 'housing';
    note = locale === 'pt-BR' ? 'Luz' : 'Electricity';
    matchedRule = 'electricity';
  } else if (barcode.utilityHint === 'internet') {
    categoryId = 'housing';
    note = 'Internet';
    matchedRule = 'internet';
  }

  if (!matchedRule) {
    for (const rule of DETECTION_RULES) {
      if (rule.patterns.some((re) => re.test(normalizedLower))) {
        categoryId = rule.categoryId;
        matchedRule = rule.ruleName;
        if (rule.forcedNotePt || rule.forcedNoteEn) {
          note = locale === 'pt-BR' ? rule.forcedNotePt ?? note : rule.forcedNoteEn ?? note;
        } else if (!note) {
          note = rule.ruleName;
        }
        break;
      }
    }
  }

  return {
    amount: amountResult.amount,
    date: dateResult.date,
    categoryId,
    note: note.trim().slice(0, 48),
    rawText,
    matchedRule,
    paymentMethod,
    isBillDueDate: dateResult.isBillDueDate,
    confidence: amountResult.confidence,
  };
}

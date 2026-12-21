import type { Locale } from '../types/finance';

export interface ParsedReceipt {
  amount: number | null;
  date: string | null; // YYYY-MM-DD
  categoryId: string;
  note: string;
  rawText: string;
  matchedRule?: string;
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

function parseNumericToken(token: string): number | null {
  const cleaned = token.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return null;

  let normalized = cleaned;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');

  if (lastComma > -1 && lastDot > -1) {
    if (lastComma > lastDot) {
      // Brazilian: 1.234,56
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // US: 1,234.56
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
      // likely thousand separator e.g. 1.250
      normalized = cleaned.replace(/\./g, '');
    }
  }

  const num = Number(normalized);
  if (!Number.isFinite(num) || num <= 0 || num >= 1_000_000) return null;
  return Math.round(num * 100) / 100;
}

function extractAmount(rawText: string): number | null {
  const lines = rawText.split(/\r?\n/);
  const totalRegex =
    /(?:valor\s+a\s+pagar|total\s+a\s+pagar|valor\s+total|valor\s+cobrado|total\s+r\$|total\s+geral|grand\s+total|amount\s+due|\btotal\b)/i;
  const moneyRegex = /(\d{1,3}(?:[.,]\d{3})*[.,]\d{2})/g;

  const prioritized: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!totalRegex.test(line)) continue;
    // Skip subtotal lines when looking for final payable total
    if (/sub\s*total/i.test(line)) continue;

    const matches = line.match(moneyRegex);
    if (matches && matches.length > 0) {
      const val = parseNumericToken(matches[matches.length - 1]);
      if (val !== null) prioritized.push(val);
    } else if (i + 1 < lines.length) {
      const nextMatches = lines[i + 1].match(moneyRegex);
      if (nextMatches && nextMatches.length > 0) {
        const val = parseNumericToken(nextMatches[0]);
        if (val !== null) prioritized.push(val);
      }
    }
  }

  if (prioritized.length > 0) {
    return prioritized[prioritized.length - 1];
  }

  // Fallback: largest valid currency value in the text
  const allMatches = rawText.match(moneyRegex) ?? [];
  let maxVal: number | null = null;
  for (const m of allMatches) {
    const v = parseNumericToken(m);
    if (v !== null && (maxVal === null || v > maxVal)) {
      maxVal = v;
    }
  }
  return maxVal;
}

function extractDate(rawText: string): string | null {
  // Prefer YYYY-MM-DD
  const isoMatch = rawText.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    if (Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
      return `${y}-${m}-${d}`;
    }
  }

  // Prefer dates near "DATA" or "VENCIMENTO" or "EMISSAO"
  const brDateRegex = /\b(\d{2})[/.-](\d{2})[/.-](20\d{2}|\d{2})\b/g;
  const lines = rawText.split(/\r?\n/);
  const candidateLines = [
    ...lines.filter((l) => /data|emiss[aã]o|vencimento|date|due/i.test(l)),
    ...lines,
  ];

  for (const line of candidateLines) {
    const matches = line.matchAll(brDateRegex);
    for (const match of matches) {
      const d = Number(match[1]);
      const m = Number(match[2]);
      let y = Number(match[3]);
      if (y < 100) y += 2000;
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 2020 && y <= 2035) {
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }
  }

  return null;
}

interface DetectionRule {
  keywords: string[];
  categoryId: string;
  forcedNotePt?: string;
  forcedNoteEn?: string;
  ruleName: string;
}

const DETECTION_RULES: DetectionRule[] = [
  {
    keywords: ['enel', 'cpfl', 'cemig', 'light', 'copel', 'celesc', 'energia', 'kwh', 'conta de luz', 'eletrica', 'elétrica'],
    categoryId: 'housing',
    forcedNotePt: 'Luz',
    forcedNoteEn: 'Electricity',
    ruleName: 'electricity',
  },
  {
    keywords: ['sabesp', 'copasa', 'sanepar', 'caesb', 'agua', 'água', 'esgoto', 'saneamento'],
    categoryId: 'housing',
    forcedNotePt: 'Água',
    forcedNoteEn: 'Water',
    ruleName: 'water',
  },
  {
    keywords: ['vivo', 'claro', 'tim', 'oi fibra', 'fibra', 'internet', 'banda larga'],
    categoryId: 'housing',
    forcedNotePt: 'Internet',
    forcedNoteEn: 'Internet',
    ruleName: 'internet',
  },
  {
    keywords: ['consorcio', 'consórcio'],
    categoryId: 'housing',
    forcedNotePt: 'Consórcio',
    forcedNoteEn: 'Consortium',
    ruleName: 'consortium',
  },
  {
    keywords: ['mensalidade', 'escola', 'colegio', 'colégio', 'faculdade', 'curso', 'universidade', 'tuition'],
    categoryId: 'health',
    forcedNotePt: 'Mensalidade',
    forcedNoteEn: 'Tuition',
    ruleName: 'tuition',
  },
  {
    keywords: ['supermercado', 'atacadao', 'atacadão', 'assai', 'assaí', 'carrefour', 'pao de acucar', 'pão de açúcar', 'mercado', 'hortifruti', 'padaria', 'acougue', 'açougue', 'grocery', 'supermarket'],
    categoryId: 'groceries',
    ruleName: 'groceries',
  },
  {
    keywords: ['ifood', 'restaurante', 'lanchonete', 'cafe', 'café', 'starbucks', 'burger', 'pizza', 'delivery', 'padoca', 'restaurant', 'coffee'],
    categoryId: 'dining',
    ruleName: 'dining',
  },
  {
    keywords: ['posto', 'combustivel', 'combustível', 'gasolina', 'etanol', 'uber', 'estacionamento', 'pedagio', 'pedágio', 'parking', 'fuel'],
    categoryId: 'transport',
    ruleName: 'transport',
  },
  {
    keywords: ['drogasil', 'droga raia', 'farmacia', 'farmácia', 'drogaria', 'pague menos', 'clinica', 'clínica', 'laboratorio', 'laboratório', 'pharmacy'],
    categoryId: 'health',
    ruleName: 'health',
  },
  {
    keywords: ['cinema', 'ingresso', 'shopping', 'livraria', 'movie', 'theater'],
    categoryId: 'leisure',
    ruleName: 'leisure',
  },
];

function extractMerchantHeader(rawText: string): string {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 3 && l.length <= 36);

  for (const line of lines.slice(0, 4)) {
    if (/cnpj|cpf|cupom|nfc-?e|data|referencia|vencimento|codigo|documento/i.test(line)) {
      continue;
    }
    const letters = (line.match(/[A-Za-zÀ-ÿ]/g) ?? []).length;
    if (letters >= 3 && letters / line.length >= 0.55) {
      const cleaned = line
        .replace(/\b(LTDA|S\.?A\.?|ME|EPP|EIRELI)\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleaned.length >= 3) {
        return cleaned
          .toLowerCase()
          .replace(/(^|\s)\S/g, (ch) => ch.toUpperCase());
      }
    }
  }
  return '';
}

export function parseReceiptText(rawText: string, locale: Locale): ParsedReceipt {
  const normalizedLower = rawText
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const amount = extractAmount(rawText);
  const date = extractDate(rawText);
  const merchant = extractMerchantHeader(rawText);

  let categoryId = 'other';
  let note = merchant;
  let matchedRule: string | undefined;

  for (const rule of DETECTION_RULES) {
    const hit = rule.keywords.some((kw) => {
      const normKw = kw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return normalizedLower.includes(normKw);
    });
    if (hit) {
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

  return {
    amount,
    date,
    categoryId,
    note: note.trim().slice(0, 48),
    rawText,
    matchedRule,
  };
}

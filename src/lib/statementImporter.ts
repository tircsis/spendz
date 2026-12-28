import type { Category, PaymentMethod, TransactionKind } from '../types/finance';

export interface ImportedTransaction {
  date: string; // YYYY-MM-DD
  amount: number; // positive
  kind: TransactionKind;
  note: string;
  categoryId: string;
  paymentMethod?: PaymentMethod;
}

const EXPENSE_KEYWORDS: { categoryId: string; words: string[] }[] = [
  {
    categoryId: 'groceries',
    words: ['mercado', 'supermercado', 'carrefour', 'pao de acucar', 'extra', 'assai', 'atacadao', 'hortifruti', 'padaria', 'grocery', 'walmart', 'costco', 'aldi', 'lidl'],
  },
  {
    categoryId: 'dining',
    words: ['ifood', 'rappi', 'ubereats', 'uber eats', 'restaurante', 'lanchonete', 'pizzaria', 'cafe', 'coffee', 'starbucks', 'burger', 'mcdonald', 'sushi', 'delivery', 'bar ', 'padoca'],
  },
  {
    categoryId: 'transport',
    words: ['uber', '99pop', '99app', 'cabify', 'combustivel', 'gasolina', 'posto', 'shell', 'ipiranga', 'estacionamento', 'pedagio', 'sem parar', 'metro', 'onibus', 'fuel', 'parking', 'taxi', 'lyft'],
  },
  {
    categoryId: 'housing',
    words: ['aluguel', 'condominio', 'enel', 'cemig', 'light', 'copel', 'sabesp', 'sanepar', 'cedae', 'energia', 'agua', 'gas ', 'internet', 'vivo', 'claro', 'tim ', 'oi ', 'iptu', 'rent', 'electricity', 'water', 'mortgage'],
  },
  {
    categoryId: 'health',
    words: ['farmacia', 'drogaria', 'droga raia', 'drogasil', 'pague menos', 'hospital', 'clinica', 'medico', 'dentista', 'consulta', 'exame', 'unimed', 'amil', 'bradesco saude', 'escola', 'faculdade', 'curso', 'udemy', 'coursera', 'pharmacy', 'doctor', 'health', 'tuition'],
  },
  {
    categoryId: 'leisure',
    words: ['cinema', 'ingresso', 'show', 'teatro', 'steam', 'playstation', 'xbox', 'nintendo', 'viagem', 'hotel', 'airbnb', 'booking', 'azul', 'latam', 'gol ', 'lazer', 'movie', 'travel', 'flight'],
  },
  {
    categoryId: 'subscriptions',
    words: ['netflix', 'spotify', 'amazon prime', 'disney', 'hbo', 'max', 'apple.com', 'google', 'youtube', 'icloud', 'chatgpt', 'openai', 'adobe', 'assinatura', 'mensalidade', 'subscription'],
  },
];

const INCOME_KEYWORDS: { categoryId: string; words: string[] }[] = [
  { categoryId: 'salary', words: ['salario', 'pagamento', 'folha', 'salary', 'payroll', 'pro-labore', 'prolabore'] },
  { categoryId: 'freelance', words: ['freelance', 'cliente', 'honorario', 'servico', 'consultoria', 'invoice'] },
  { categoryId: 'dividends', words: ['dividendo', 'jcp', 'rendimento', 'provento', 'fii', 'dividend', 'interest'] },
];

function guessCategory(note: string, kind: TransactionKind, categories: Category[]): string {
  const lower = note.toLowerCase();
  const validIds = new Set(categories.map((c) => c.id));
  const table = kind === 'income' ? INCOME_KEYWORDS : EXPENSE_KEYWORDS;
  for (const row of table) {
    if (validIds.has(row.categoryId) && row.words.some((w) => lower.includes(w))) {
      return row.categoryId;
    }
  }
  if (kind === 'income') return validIds.has('other_income') ? 'other_income' : categories.find((c) => c.kind === 'income')?.id ?? 'salary';
  return validIds.has('other') ? 'other' : categories.find((c) => (c.kind ?? 'expense') === 'expense')?.id ?? 'other';
}

function guessPaymentMethod(note: string): PaymentMethod | undefined {
  const lower = note.toLowerCase();
  if (lower.includes('pix')) return 'pix';
  if (lower.includes('credito') || lower.includes('crédito') || lower.includes('credit') || lower.includes('fatura')) return 'credit';
  if (lower.includes('debito') || lower.includes('débito') || lower.includes('debit')) return 'debit';
  if (lower.includes('saque') || lower.includes('dinheiro') || lower.includes('cash')) return 'cash';
  if (lower.includes('ted') || lower.includes('doc') || lower.includes('transf')) return 'transfer';
  return undefined;
}

function parseDateToken(raw: string): string | null {
  const s = raw.trim().replace(/['"]/g, '');
  // ISO YYYY-MM-DD or YYYY/MM/DD
  const iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (iso) {
    const [, y, m, d] = iso;
    const mi = Number(m);
    const di = Number(d);
    if (mi >= 1 && mi <= 12 && di >= 1 && di <= 31) {
      return `${y}-${String(mi).padStart(2, '0')}-${String(di).padStart(2, '0')}`;
    }
  }
  // OFX YYYYMMDD
  const ofx = s.match(/^(\d{4})(\d{2})(\d{2})/);
  if (ofx) {
    const [, y, m, d] = ofx;
    const mi = Number(m);
    const di = Number(d);
    if (mi >= 1 && mi <= 12 && di >= 1 && di <= 31) {
      return `${y}-${m}-${d}`;
    }
  }
  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmy) {
    let a = Number(dmy[1]);
    let b = Number(dmy[2]);
    const y = dmy[3];
    // Assume DD/MM/YYYY unless second number > 12 (MM/DD/YYYY)
    if (b > 12 && a <= 12) {
      const tmp = a;
      a = b;
      b = tmp;
    }
    if (b >= 1 && b <= 12 && a >= 1 && a <= 31) {
      return `${y}-${String(b).padStart(2, '0')}-${String(a).padStart(2, '0')}`;
    }
  }
  return null;
}

function parseAmountToken(raw: string): number | null {
  let s = raw.trim().replace(/['"]/g, '');
  if (!s) return null;
  let negative = false;
  if (s.startsWith('(') && s.endsWith(')')) {
    negative = true;
    s = s.slice(1, -1);
  }
  s = s.replace(/[^\d.,+-]/g, '');
  if (!s) return null;
  if (s.startsWith('-')) {
    negative = true;
    s = s.slice(1);
  } else if (s.startsWith('+')) {
    s = s.slice(1);
  }
  if (!s || !/\d/.test(s)) return null;

  const hasComma = s.includes(',');
  const hasDot = s.includes('.');
  if (hasComma && hasDot) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (hasComma) {
    // If exactly 2 digits after comma or single comma, treat as decimal
    const parts = s.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      s = `${parts[0]}.${parts[1]}`;
    } else {
      s = s.replace(/,/g, '');
    }
  }

  const val = Number(s);
  if (!Number.isFinite(val) || val === 0) return null;
  return negative ? -Math.abs(val) : val;
}

function parseCsvLine(line: string, delimiter: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function parseOfx(text: string, categories: Category[]): ImportedTransaction[] {
  const blocks = text.split(/<STMTTRN>/i).slice(1);
  const out: ImportedTransaction[] = [];
  for (const block of blocks) {
    const body = block.split(/<\/STMTTRN>/i)[0] ?? block;
    const dateMatch = body.match(/<DTPOSTED>([^<\r\n]+)/i);
    const amtMatch = body.match(/<TRNAMT>([^<\r\n]+)/i);
    const memoMatch = body.match(/<MEMO>([^<\r\n]+)/i);
    const nameMatch = body.match(/<NAME>([^<\r\n]+)/i);
    const date = dateMatch ? parseDateToken(dateMatch[1]) : null;
    const amt = amtMatch ? parseAmountToken(amtMatch[1]) : null;
    if (!date || amt === null) continue;
    const note = (memoMatch?.[1] || nameMatch?.[1] || 'OFX').trim().slice(0, 80);
    const kind: TransactionKind = amt > 0 ? 'income' : 'expense';
    out.push({
      date,
      amount: Math.round(Math.abs(amt) * 100) / 100,
      kind,
      note,
      categoryId: guessCategory(note, kind, categories),
      paymentMethod: guessPaymentMethod(note),
    });
  }
  return out;
}

function parseCsv(text: string, categories: Category[]): ImportedTransaction[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  const sample = lines[0];
  const semiCount = (sample.match(/;/g) ?? []).length;
  const commaCount = (sample.match(/,/g) ?? []).length;
  const tabCount = (sample.match(/\t/g) ?? []).length;
  const delimiter = tabCount > semiCount && tabCount > commaCount ? '\t' : semiCount >= commaCount ? ';' : ',';

  const header = parseCsvLine(lines[0], delimiter).map((h) => h.toLowerCase());
  const dateIdx = header.findIndex((h) => /data|date|dt/.test(h));
  const amtIdx = header.findIndex((h) => /valor|amount|value|quantia|total|trnamt/.test(h));
  const noteIdx = header.findIndex((h) => /desc|nota|note|memo|historico|histórico|estabelec|title|título|nome|name/.test(h));
  const typeIdx = header.findIndex((h) => /^tipo$|^type$/.test(h));

  const startRow = dateIdx >= 0 || amtIdx >= 0 ? 1 : 0;
  const out: ImportedTransaction[] = [];

  for (let r = startRow; r < lines.length; r += 1) {
    const cols = parseCsvLine(lines[r], delimiter);
    if (cols.length < 2) continue;

    let date: string | null = dateIdx >= 0 && cols[dateIdx] ? parseDateToken(cols[dateIdx]) : null;
    if (!date) {
      for (const c of cols) {
        const parsed = parseDateToken(c);
        if (parsed) {
          date = parsed;
          break;
        }
      }
    }

    let rawAmt: number | null = amtIdx >= 0 && cols[amtIdx] ? parseAmountToken(cols[amtIdx]) : null;
    if (rawAmt === null) {
      for (let i = cols.length - 1; i >= 0; i -= 1) {
        if (i === dateIdx) continue;
        if (/^-?\(?R?\$?\s?[\d.,]+\)?$/i.test(cols[i].trim()) || /^[\d.,]+$/.test(cols[i].trim())) {
          const parsed = parseAmountToken(cols[i]);
          if (parsed !== null) {
            rawAmt = parsed;
            break;
          }
        }
      }
    }

    if (!date || rawAmt === null) continue;

    let note = noteIdx >= 0 && cols[noteIdx] ? cols[noteIdx].trim() : '';
    if (!note) {
      note =
        cols.find(
          (c, idx) =>
            idx !== dateIdx &&
            idx !== amtIdx &&
            idx !== typeIdx &&
            c.trim().length > 1 &&
            !/^[\d.,+-]+$/.test(c.trim())
        ) ?? 'Importado';
    }
    note = note.slice(0, 80);

    let kind: TransactionKind = rawAmt > 0 ? 'income' : 'expense';
    if (typeIdx >= 0 && cols[typeIdx]) {
      const tp = cols[typeIdx].toLowerCase();
      if (/invest/.test(tp)) kind = 'investment';
      else if (/receit|income|credit|entrada|dep/.test(tp)) kind = 'income';
      else if (/desp|expens|debit|sa[ií]da|compra/.test(tp)) kind = 'expense';
    }

    out.push({
      date,
      amount: Math.round(Math.abs(rawAmt) * 100) / 100,
      kind,
      note,
      categoryId: guessCategory(note, kind, categories),
      paymentMethod: guessPaymentMethod(note),
    });
  }

  return out;
}

export function parseBankStatement(
  rawText: string,
  categories: Category[]
): ImportedTransaction[] {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return [];
  if (/<STMTTRN>/i.test(cleaned)) {
    return parseOfx(cleaned, categories);
  }
  return parseCsv(cleaned, categories);
}

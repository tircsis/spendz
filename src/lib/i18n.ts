import type { Category, Currency, Locale } from '../types/finance';

export function formatCurrency(value: number, locale: Locale, currency: Currency): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: Math.abs(value) % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatCurrencyFull(value: number, locale: Locale, currency: Currency): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatMonthLabel(monthKey: string, locale: Locale): string {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, m - 1, 1);
  const label = new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: 'numeric',
  }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1).replace('.', '');
}

export function formatDayHeading(dateStr: string, locale: Locale): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const todayStr = toDateStr(now);
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const yestStr = toDateStr(yest);

  if (dateStr === todayStr) return locale === 'pt-BR' ? 'Hoje' : 'Today';
  if (dateStr === yestStr) return locale === 'pt-BR' ? 'Ontem' : 'Yesterday';

  const formatted = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).format(target);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return getMonthKey(d);
}

export function getDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function getCategoryName(cat: Category, locale: Locale): string {
  return locale === 'pt-BR' ? cat.namePt : cat.nameEn;
}

export function detectInitialLocale(): { locale: Locale; currency: Currency } {
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('pt')) {
    return { locale: 'pt-BR', currency: 'BRL' };
  }
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en')) {
    return { locale: 'en-US', currency: 'USD' };
  }
  return { locale: 'pt-BR', currency: 'BRL' };
}

export const STRINGS = {
  'pt-BR': {
    appName: 'Econiq',
    appTitle: 'Econiq: Gestão de Gastos',
    slogan: 'Veja para onde vai. Decida onde sobra.',
    tabOverview: 'Painel',
    tabAnalytics: 'Análises',
    tabHistory: 'Extrato',
    addExpense: 'Novo gasto',
    // Onboarding & Profiles
    onboardingSubtitle: 'Configure em 10 segundos e veja seus gráficos desde o dia 1.',
    profileTypeLabel: 'Tipo de perfil',
    profilePersonal: 'Pessoal',
    profileBusiness: 'Empresarial',
    profileNameLabel: 'Nome do perfil',
    profileNamePlaceholderPersonal: 'Ex: Tiago',
    profileNamePlaceholderBusiness: 'Ex: Minha Empresa',
    profileNameRequired: 'Informe um nome para o perfil',
    profilesTitle: 'Perfis',
    newProfile: 'Novo perfil',
    activeTag: 'Ativo',
    switchProfile: 'Trocar perfil',
    confirmDeleteProfile: 'Excluir este perfil e todos os seus dados?',
    cancel: 'Cancelar',
    langCurrency: 'Idioma e Moeda',
    monthlyLimitLabel: 'Teto de gastos mensal (opcional)',
    monthlyLimitQuestion: 'Quanto você pretende gastar no máximo este mês?',
    monthlyLimitHint: 'Alimenta os alertas de ritmo e economia sem precisar conectar banco.',
    startWithDemo: 'Começar com dados de exemplo',
    startBlank: 'Começar do zero',
    // Overview
    totalSpentMonth: 'Total gasto no mês',
    ofLimitUsed: 'do limite usado',
    remaining: 'restam',
    overLimit: 'acima do limite',
    noLimitSet: 'Sem teto definido',
    setLimitCta: 'Definir teto',
    topExpenseTitle: 'Maior Vilão do Mês',
    ofSpending: 'dos gastos',
    vsLastMonth: 'vs. mês passado',
    newThisMonth: 'Novo este mês',
    savingsRadarTitle: 'Onde Economizar',
    allGoodTitle: 'Tudo sob controle',
    allGoodBody: 'Seu ritmo está equilibrado e nenhuma categoria disparou neste mês.',
    recentEntries: 'Últimos lançamentos',
    seeAll: 'Ver tudo',
    emptyMonthTitle: 'Nenhum gasto neste mês',
    emptyMonthBody: 'Toque no botão + abaixo para registrar em menos de 5 segundos.',
    avoidableTag: 'Evitável',
    recurringTag: 'Recorrente',
    essentialTag: 'Essencial',
    flexibleTag: 'Flexível',
    savePerYear: 'ano',
    // Quick Entry
    newEntryTitle: 'Lançamento Rápido',
    editEntryTitle: 'Editar Lançamento',
    today: 'Hoje',
    yesterday: 'Ontem',
    pickDate: 'Data',
    notePlaceholder: 'Adicionar nota opcional...',
    avoidableToggle: 'Gasto evitável / supérfluo',
    avoidableDesc: 'Prioriza este gasto nas sugestões de corte',
    recurringToggle: 'Repetir todo mês',
    recurringDesc: 'Cria automaticamente nos próximos meses',
    kindExpense: 'Despesa',
    kindIncome: 'Receita',
    kindInvestment: 'Investimento',
    balanceLabel: 'Saldo do mês',
    incomeLabel: 'Receitas',
    expensesLabel: 'Despesas',
    investedLabel: 'Investido',
    cashflowTitle: 'Fluxo do mês',
    specificBillsLabel: 'Contas e despesas específicas',
    savingsRateLabel: 'Taxa investida',
    onlyExpense: 'Despesas',
    onlyIncome: 'Receitas',
    onlyInvestment: 'Investimentos',
    paidTag: 'Pago',
    unpaidTag: 'Não pago',
    onlyUnpaid: 'Não pagos',
    markAsPaid: 'Marcar pago',
    billsDueTitle: 'Contas a pagar',
    dueToday: 'Vence hoje',
    overdue: 'Vencida',
    dueSoon: 'A vencer',
    reminderNotifTitle: 'Despesa vencendo hoje!',
    paymentStatusLabel: 'Status',
    scanReceiptBtn: 'Escanear cupom / conta',
    scanTitle: 'Escanear Cupom ou Conta',
    scanTakePhoto: 'Tirar foto / Escolher imagem',
    scanTrySample: 'Cupom Mercado',
    scanTryBill: 'Conta de luz',
    scanReading: 'Lendo texto do cupom...',
    scanSuccess: 'Cupom lido! Confira os dados e toque em Salvar.',
    scanNoAmount: 'Texto lido, mas não encontramos o valor. Digite manualmente.',
    scanError: 'Não foi possível ler a imagem. Tente uma foto mais nítida.',
    scanBetaNote: 'Recurso em Beta — a leitura automática pode exigir ajustes manuais em fotos com pouca luz ou texto pequeno.',
    save: 'Salvar',
    saveChanges: 'Atualizar',
    delete: 'Excluir',
    invalidAmount: 'Informe um valor maior que zero',
    // Analytics
    periodMonth: 'Este mês',
    period3Months: '3 meses',
    periodYear: 'Ano',
    filterAll: 'Todos',
    filterEssential: 'Essenciais',
    filterFlexible: 'Flexíveis',
    chartDonutTitle: 'Onde está a maior despesa',
    chartDonutHint: 'Toque em uma fatia para filtrar os lançamentos',
    totalLabel: 'Total',
    clearFilter: 'Mostrar todas',
    chartCompareTitle: 'Mês atual vs. média anterior',
    chartCompareHint: 'A linha marca sua média dos últimos 3 meses',
    avg3mLabel: 'Média 3m',
    aboveNormal: 'acima',
    belowNormal: 'abaixo',
    chartBurnTitle: 'Curva de ritmo diário',
    chartBurnHint: 'Gasto acumulado vs. ritmo ideal para o teto',
    idealPace: 'Ritmo ideal',
    actualPace: 'Gasto real',
    projectedEnd: 'Projeção final',
    chartAntTitle: 'Efeito Formiga',
    chartAntHint: 'Pequenos hábitos frequentes e impacto anual',
    perMonth: 'mês',
    perYear: 'ano',
    antEmpty: 'Sem gastos repetitivos suficientes neste período.',
    entriesCount: 'lançamentos',
    // History
    searchPlaceholder: 'Buscar por nota ou categoria...',
    allCategories: 'Todas',
    onlyAvoidable: 'Evitáveis',
    onlyRecurring: 'Recorrentes',
    allMonths: 'Todos os meses',
    sortByDate: 'Data',
    sortByAmount: 'Valor',
    sortAsc: 'Crescente',
    sortDesc: 'Decrescente',
    incomeSectionTitle: 'Receitas',
    expensesSectionTitle: 'Despesas e Investimentos',
    noResults: 'Nenhum lançamento encontrado.',
    totalFiltered: 'Total filtrado',
    confirmDelete: 'Excluir este gasto?',
    // Settings
    settingsTitle: 'Ajustes',
    settingsLimit: 'Teto mensal',
    settingsTheme: 'Aparência',
    themeLight: 'Claro',
    themeDark: 'Escuro',
    settingsRecurring: 'Gastos recorrentes automáticos',
    noRecurring: 'Nenhum gasto recorrente ativo.',
    everyDay: 'Todo dia',
    settingsCategories: 'Categorias',
    settingsData: 'Dados e backup',
    exportCsv: 'Exportar CSV',
    exportBackup: 'Backup JSON',
    importBackup: 'Restaurar JSON',
    resetDemo: 'Carregar dados de exemplo',
    clearAll: 'Apagar tudo',
    backupImported: 'Backup restaurado com sucesso!',
    backupError: 'Arquivo de backup inválido.',
    demoLoaded: 'Dados de exemplo carregados!',
    confirmClear: 'Apagar todos os lançamentos e regras recorrentes?',
    close: 'Fechar',
  },
  'en-US': {
    appName: 'Econiq',
    appTitle: 'Econiq: Expense Tracker',
    slogan: 'See where it goes. Spot where to save.',
    tabOverview: 'Overview',
    tabAnalytics: 'Insights',
    tabHistory: 'History',
    addExpense: 'Add expense',
    // Onboarding & Profiles
    onboardingSubtitle: 'Set up in 10 seconds and get clear charts from day 1.',
    profileTypeLabel: 'Profile type',
    profilePersonal: 'Personal',
    profileBusiness: 'Business',
    profileNameLabel: 'Profile name',
    profileNamePlaceholderPersonal: 'e.g. Alex',
    profileNamePlaceholderBusiness: 'e.g. My Company',
    profileNameRequired: 'Enter a profile name',
    profilesTitle: 'Profiles',
    newProfile: 'New profile',
    activeTag: 'Active',
    switchProfile: 'Switch profile',
    confirmDeleteProfile: 'Delete this profile and all its data?',
    cancel: 'Cancel',
    langCurrency: 'Language & Currency',
    monthlyLimitLabel: 'Monthly spending limit (optional)',
    monthlyLimitQuestion: 'What is the maximum you plan to spend this month?',
    monthlyLimitHint: 'Powers pacing and savings alerts without linking any bank account.',
    startWithDemo: 'Start with sample data',
    startBlank: 'Start from scratch',
    // Overview
    totalSpentMonth: 'Total spent this month',
    ofLimitUsed: 'of limit used',
    remaining: 'left',
    overLimit: 'over limit',
    noLimitSet: 'No limit set',
    setLimitCta: 'Set limit',
    topExpenseTitle: 'Top Expense',
    ofSpending: 'of spending',
    vsLastMonth: 'vs. last month',
    newThisMonth: 'New this month',
    savingsRadarTitle: 'Savings Radar',
    allGoodTitle: 'All on track',
    allGoodBody: 'Your pace is balanced and no category spiked this month.',
    recentEntries: 'Recent entries',
    seeAll: 'See all',
    emptyMonthTitle: 'No expenses this month',
    emptyMonthBody: 'Tap the + button below to log one in under 5 seconds.',
    avoidableTag: 'Avoidable',
    recurringTag: 'Recurring',
    essentialTag: 'Essential',
    flexibleTag: 'Flexible',
    savePerYear: 'yr',
    // Quick Entry
    newEntryTitle: 'Quick Entry',
    editEntryTitle: 'Edit Expense',
    today: 'Today',
    yesterday: 'Yesterday',
    pickDate: 'Date',
    notePlaceholder: 'Add optional note...',
    avoidableToggle: 'Avoidable / impulse spend',
    avoidableDesc: 'Prioritizes this expense in saving suggestions',
    recurringToggle: 'Repeat every month',
    recurringDesc: 'Auto-adds this entry in future months',
    kindExpense: 'Expense',
    kindIncome: 'Income',
    kindInvestment: 'Investment',
    balanceLabel: 'Monthly balance',
    incomeLabel: 'Income',
    expensesLabel: 'Expenses',
    investedLabel: 'Invested',
    cashflowTitle: 'Monthly cashflow',
    specificBillsLabel: 'Specific bills & expenses',
    savingsRateLabel: 'Invested rate',
    onlyExpense: 'Expenses',
    onlyIncome: 'Income',
    onlyInvestment: 'Investments',
    paidTag: 'Paid',
    unpaidTag: 'Unpaid',
    onlyUnpaid: 'Unpaid',
    markAsPaid: 'Mark paid',
    billsDueTitle: 'Bills due',
    dueToday: 'Due today',
    overdue: 'Overdue',
    dueSoon: 'Upcoming',
    reminderNotifTitle: 'Bill due today!',
    paymentStatusLabel: 'Status',
    scanReceiptBtn: 'Scan receipt / bill',
    scanTitle: 'Scan Receipt or Bill',
    scanTakePhoto: 'Take photo / Choose image',
    scanTrySample: 'Sample receipt',
    scanTryBill: 'Utility bill',
    scanReading: 'Reading receipt text...',
    scanSuccess: 'Receipt scanned! Review and tap Save.',
    scanNoAmount: 'Text read, but no total found. Enter amount manually.',
    scanError: 'Could not read image. Try a clearer photo.',
    scanBetaNote: 'Beta feature — automatic reading may need manual adjustments on low-light or small-text photos.',
    save: 'Save',
    saveChanges: 'Update',
    delete: 'Delete',
    invalidAmount: 'Enter an amount greater than zero',
    // Analytics
    periodMonth: 'This month',
    period3Months: '3 months',
    periodYear: 'Year',
    filterAll: 'All',
    filterEssential: 'Essential',
    filterFlexible: 'Flexible',
    chartDonutTitle: 'Where your money goes',
    chartDonutHint: 'Tap a slice to filter transactions',
    totalLabel: 'Total',
    clearFilter: 'Show all',
    chartCompareTitle: 'Current vs. 3-month avg',
    chartCompareHint: 'Marker shows your 3-month category average',
    avg3mLabel: '3m avg',
    aboveNormal: 'above',
    belowNormal: 'below',
    chartBurnTitle: 'Daily burn rate',
    chartBurnHint: 'Cumulative spend vs. ideal pace toward limit',
    idealPace: 'Ideal pace',
    actualPace: 'Actual spend',
    projectedEnd: 'Projected end',
    chartAntTitle: 'Small Leaks (Ant Effect)',
    chartAntHint: 'Frequent small habits and annual impact',
    perMonth: 'mo',
    perYear: 'yr',
    antEmpty: 'Not enough repeated expenses in this period.',
    entriesCount: 'entries',
    // History
    searchPlaceholder: 'Search by note or category...',
    allCategories: 'All',
    onlyAvoidable: 'Avoidable',
    onlyRecurring: 'Recurring',
    allMonths: 'All months',
    sortByDate: 'Date',
    sortByAmount: 'Amount',
    sortAsc: 'Asc',
    sortDesc: 'Desc',
    incomeSectionTitle: 'Income',
    expensesSectionTitle: 'Expenses & Investments',
    noResults: 'No matching entries found.',
    totalFiltered: 'Filtered total',
    confirmDelete: 'Delete this expense?',
    // Settings
    settingsTitle: 'Settings',
    settingsLimit: 'Monthly limit',
    settingsTheme: 'Appearance',
    themeLight: 'Light',
    themeDark: 'Dark',
    settingsRecurring: 'Automated recurring expenses',
    noRecurring: 'No active recurring rules.',
    everyDay: 'Every day',
    settingsCategories: 'Categories',
    settingsData: 'Data & backup',
    exportCsv: 'Export CSV',
    exportBackup: 'Backup JSON',
    importBackup: 'Restore JSON',
    resetDemo: 'Load sample data',
    clearAll: 'Clear all data',
    backupImported: 'Backup restored successfully!',
    backupError: 'Invalid backup file.',
    demoLoaded: 'Sample data loaded!',
    confirmClear: 'Delete all expenses and recurring rules?',
    close: 'Close',
  },
} as const;

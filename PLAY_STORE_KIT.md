# SpendZ — Google Play Store Publishing Kit

Guia completo com **todos os textos, metadados, respostas de Data Safety, política de privacidade, configuração do Google AdMob e passo a passo de publicação** do **SpendZ** na Google Play Console.

> **Arquivos prontos no projeto:**
> - **AAB assinado (upload Play Store):** `releases/spendz-release.aab` *(mantido local, fora do Git)*
> - **APK de debug (testes diretos):** `releases/spendz-debug.apk`
> - **Ícone Play Store (512×512):** `play-store/icon-512x512.png`
> - **Feature Graphic (1024×500):** `play-store/feature-graphic-1024x500.png`
> - **Política de Privacidade (HTML):** `public/privacy.html` *(hospede em uma URL pública HTTPS)*
> - **Template `app-ads.txt`:** `public/app-ads.txt` *(hospede na raiz do seu domínio após ativar o AdMob)*
> - **Chave de assinatura (upload keystore):** `android/spendz-upload.keystore` *(faça backup seguro — nunca suba para o Git!)*

---

## 1. Informações Gerais da Ficha (Store Settings)

| Campo | Valor sugerido |
| :--- | :--- |
| **Nome do Pacote (`applicationId`)** | `com.tircsis.spendz` |
| **Versão inicial** | `1.0.0` (`versionCode: 2`) |
| **Tipo** | App |
| **Gratuito ou Pago** | Gratuito |
| **Contém anúncios?** | **Sim** (preparado para Google AdMob) |
| **Categoria** | Finanças (`Finance`) |
| **Tags sugeridas** | Controle financeiro, Orçamento, Despesas, Economia, Pessoal e Empresarial |
| **Classificação indicativa** | Livre (para todos os públicos) |
| **E-mail de suporte** | `SEU_EMAIL_DE_SUPORTE@dominio.com` *(substitua antes de publicar)* |
| **Site / URL da Política** | `https://SEU_DOMINIO/privacy.html` *(pode usar GitHub Pages grátis!)* |

---

## 2. Títulos (≤ 30 caracteres) e Descrições Curtas (≤ 80 caracteres) — 9 Idiomas

| Idioma | Título (≤ 30 chars) | Descrição curta (≤ 80 chars) |
| :--- | :--- | :--- |
| **Português (`pt-BR`)** | `SpendZ: Controle de Gastos` *(26)* | `Controle gastos, receitas, investimentos e contas a pagar com gráficos claros.` *(78)* |
| **English (`en-US`)** | `SpendZ: Expense Tracker` *(23)* | `Track spending, income, investments & bills due with clear charts in 9 langs.` *(77)* |
| **Español (`es-ES`)** | `SpendZ: Control de Gastos` *(25)* | `Controla gastos, ingresos, inversiones y facturas con gráficos claros.` *(70)* |
| **Français (`fr-FR`)** | `SpendZ : Suivi des Dépenses` *(27)* | `Suivez dépenses, revenus, placements et factures avec des graphiques clairs.` *(76)* |
| **Deutsch (`de-DE`)** | `SpendZ: Ausgaben-Tracker` *(24)* | `Verwalte Ausgaben, Einnahmen, Anlagen & offene Rechnungen mit klaren Charts.` *(76)* |
| **日本語 (`ja-JP`)** | `SpendZ：家計簿・支出管理` *(15)* | `支出・収入・投資・支払予定を簡単管理。9言語・多通貨対応の見やすいグラフ。` *(37)* |
| **हिन्दी (`hi-IN`)** | `SpendZ: खर्च ट्रैकर` *(19)* | `खर्च, आय, निवेश और बकाया बिल ट्रैक करें। 9 भाषाएँ और कई मुद्राएँ।` *(66)* |
| **العربية (`ar-SA`)** | `SpendZ: تتبع المصاريف` *(21)* | `تتبع المصاريف والدخل والاستثمارات والفواتير مع رسوم بيانية واضحة.` *(66)* |
| **Русский (`ru-RU`)** | `SpendZ: Учёт расходов` *(21)* | `Контроль расходов, доходов, инвестиций и счетов с наглядными графиками.` *(71)* |

---

## 3. Descrição Completa (≤ 4.000 caracteres)

### Português (`pt-BR`)
```text
Veja para onde vai o seu dinheiro. Decida onde sobra.

O SpendZ é um aplicativo moderno, rápido e intuitivo de controle financeiro pessoal e empresarial. Sem cadastros complicados ou conexão bancária obrigatória: em menos de 5 segundos você registra receitas, despesas ou investimentos e já acompanha gráficos claros do seu mês.

PRINCIPAIS RECURSOS

• Múltiplos Perfis (Pessoal e Empresarial)
Crie quantos perfis precisar — um para suas contas pessoais e outro para seu negócio ou projeto — cada um com seu nome, idioma, moeda, teto mensal e histórico 100% isolado no dispositivo.

• Fluxo Completo: Receitas, Despesas, Investimentos e Saldo
Saiba exatamente quanto entrou, quanto saiu, quanto você investiu e qual é o saldo real do mês, além da sua taxa de investimento (%).

• Lançamento Rápido (em menos de 5 segundos)
Valor focado com algarismos alinhados, grade fixa de categorias, atalhos para contas específicas (Luz, Água, Internet, Consórcio, Mensalidade, Aluguel, Condomínio, Celular), sugestões de notas recentes e opção de repetir todo mês automaticamente.

• Contas a Pagar e Alertas de Vencimento
Marque qualquer despesa como Pago ou Não pago. Para contas futuras em aberto, o SpendZ exibe o card "Contas a pagar" no painel e envia notificações no dia do vencimento para você não esquecer.

• 4 Gráficos Estratégicos Interativos
1. Rosca (Donut) com a maior despesa em destaque e filtro ao toque.
2. Barras comparativas: mês atual vs. média dos últimos 3 meses.
3. Curva de ritmo diário (Burn Rate) com projeção de fechamento frente ao teto.
4. Efeito Formiga: pequenos gastos frequentes e impacto anual.

• Radar de Economia ("Onde Economizar")
Alertas inteligentes e objetivos que apontam desvios de média, concentração excessiva, efeito formiga e risco de estouro do teto mensal.

• Extrato Inteligente por Mês
Visualize suas finanças mês a mês ou em todos os meses, com Receitas sempre no topo, busca por texto, filtros por tipo/status e ordenação por data ou valor (crescente ou decrescente).

• Scanner de Cupom / Conta (Beta)
Capture fotos de cupons ou contas diretamente pela câmera do Android ou galeria com reconhecimento de texto local (OCR). Recurso em Beta: em fotos com pouca luz ou texto pequeno, revise o valor antes de salvar.

• Global por Natureza
9 idiomas integrados (Português, Inglês, Espanhol, Francês, Alemão, Japonês, Hindi, Árabe com suporte RTL e Russo) e mais de 50 moedas locais com detecção automática pelo aparelho.

• Privacidade e Controle Total
Seus lançamentos ficam salvos localmente no dispositivo. Exporte para CSV ou faça backup/restauração em JSON a qualquer momento.
```

### English (`en-US`)
```text
See where it goes. Spot where to save.

SpendZ is a fast, modern, and intuitive personal and business expense tracker. No bank linking or tedious signup: log expenses, income, or investments in under 5 seconds and get instant visual clarity on where your money goes.

KEY FEATURES

• Multi-Profile (Personal & Business)
Create separate profiles for personal finances and business projects, each with its own name, language, currency, monthly limit, and completely isolated local history.

• Complete Cashflow: Income, Expenses, Investments & Balance
Track what comes in, what goes out, how much you invest, your real monthly balance, and your invested rate (%).

• Ultra-Fast Entry (< 5 seconds)
Focused tabular-nums amount input, fixed category grid, one-tap presets for recurring bills (Electricity, Water, Internet, Rent, Tuition, Mobile Plan), smart note suggestions, avoidable spending tags, and automated monthly repeats.

• Paid / Unpaid Status & Due-Date Reminders
Mark expenses as Paid or Unpaid. Upcoming bills appear in your Overview reminder card and trigger local push notifications on their due date so you never miss a payment.

• 4 Interactive Strategic Charts
1. Donut chart highlighting your top expense with tap-to-filter breakdown.
2. Comparative horizontal bars: current month vs. 3-month average.
3. Daily burn rate curve with projected month-end spend vs. limit.
4. Small Leaks (Ant Effect) ranking frequent low-ticket habits and annual impact.

• Savings Radar
Deterministic local insights alerting you to category spikes, frequent small purchases, high spending concentration, and budget pace overruns.

• Monthly History & Smart Sorting
Browse by month or across all months, with Income always grouped at the top followed by Expenses and Investments. Search, filter by status/type/category, and sort by date or amount (ascending/descending).

• Receipt & Bill Scanner (Beta)
Capture receipts or utility bills using your camera or gallery with local on-device OCR. Beta feature: please review extracted values on low-light or small-text photos.

• Built for the World
9 full languages (English, Portuguese, Spanish, French, German, Japanese, Hindi, Arabic with RTL layout, and Russian) and 50+ local national currencies with automatic region detection.

• Privacy First
All financial records stay locally on your device. Export CSV reports or JSON backups anytime.
```

---

## 4. Respostas para Segurança dos Dados (Google Play Data Safety)

### Caso publique COM anúncios (Google AdMob ativo)
- **O app coleta ou compartilha algum tipo de dado?** **Sim** (por causa do SDK de anúncios Google AdMob).
- **Todos os dados são criptografados em trânsito?** **Sim**.
- **Os usuários podem solicitar a exclusão de dados?** **Sim** (excluindo perfis/dados em *Ajustes → Apagar tudo* ou desinstalando o app).
- **Dados coletados / compartilhados (via AdMob):**
  - *IDs do dispositivo ou outros IDs* (`Advertising ID`): Coletado e compartilhado para **Publicidade ou marketing**.
  - *Localização aproximada* (derivada de IP pelo AdMob): Coletado para **Publicidade/análise** (se aplicável à configuração AdMob).
  - *Informações financeiras do usuário*: **NÃO coletado / NÃO compartilhado** (100% local no dispositivo).
  - *Fotos e vídeos (Scanner de Cupom Beta)*: **NÃO coletado / NÃO compartilhado** (processado localmente no dispositivo e descartado).

---

## 5. Como Ativar o Google AdMob com seus IDs Reais

O app já está pronto em:
- [src/lib/ads.ts](file:///home/antigravity/econiq/src/lib/ads.ts) (configuração + limite de frequência: 1 interstitial a cada 5 lançamentos salvos)
- [src/components/AdBannerSlot.tsx](file:///home/antigravity/econiq/src/components/AdBannerSlot.tsx) (espaço reservado acima da barra inferior)
- [android/app/src/main/java/com/spendz/app/SpendZAdsPlugin.java](file:///home/antigravity/econiq/android/app/src/main/java/com/spendz/app/SpendZAdsPlugin.java) (ponte nativa Capacitor pronta para o SDK)
- [android/app/src/main/AndroidManifest.xml](file:///home/antigravity/econiq/android/app/src/main/AndroidManifest.xml) (`AD_ID` + `APPLICATION_ID` de teste oficial do Google)
- [public/app-ads.txt](file:///home/antigravity/econiq/public/app-ads.txt) (modelo para validação do domínio)

**Passo a passo para ativar anúncios reais:**
1. Crie uma conta em [admob.google.com](https://admob.google.com) e cadastre o app **SpendZ** (`com.tircsis.spendz`).
2. Copie o **App ID** (`ca-app-pub-XXXX~YYYY`) e substitua no `AndroidManifest.xml` (`com.google.android.gms.ads.APPLICATION_ID`).
3. Crie um arquivo `.env` na raiz com:
   ```env
   VITE_ADS_ENABLED=true
   VITE_ADMOB_BANNER_ID=ca-app-pub-XXXX/BANNER_ID
   VITE_ADMOB_INTERSTITIAL_ID=ca-app-pub-XXXX/INTERSTITIAL_ID
   ```
4. No `android/app/build.gradle`, adicione a dependência `implementation 'com.google.android.gms:play-services-ads:<versão_atual>'` e conecte `MobileAds.initialize`, `AdView` e `InterstitialAd` dentro de `SpendZAdsPlugin.java`.
5. Substitua `pub-0000000000000000` em `public/app-ads.txt` pelo seu Publisher ID e publique na raiz do seu site.

---

## 6. Checklist para Publicar o `.aab` na Google Play Console

1. **Guarde o keystore em local seguro!**
   - Arquivo: `android/spendz-upload.keystore`
   - Propriedades: `android/keystore.properties`
   - *(Nunca commite esses dois arquivos! Se perder o keystore, precisará solicitar redefinição de chave de upload no Google Play Support.)*
2. **Hospede a Política de Privacidade:** publique `public/privacy.html` (ex.: GitHub Pages grátis em `https://tircsis.github.io/econiq/privacy.html`) e atualize o e-mail `support@spendz.app` para seu e-mail real de suporte.
3. **Crie o app na Play Console:** nome `SpendZ: Controle de Gastos`, idioma padrão `Português (Brasil)` ou `English (US)`, adicione as traduções da tabela acima.
4. **Faça upload de `releases/spendz-release.aab`** na faixa **Teste fechado (Closed Testing)** — contas pessoais novas na Play Store precisam de **12 testadores ativos por 14 dias** antes de liberar produção.
5. **Envie os gráficos:** `play-store/icon-512x512.png`, `play-store/feature-graphic-1024x500.png` e pelo menos 2 screenshots do app no celular (modo claro/escuro).
6. **Preencha Classificação Indicativa, Público-alvo (18+ ou 13+), Anúncios (Sim) e Segurança dos dados** e envie para revisão!

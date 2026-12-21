# Econiq: Gestão de Gastos / Expense Tracker

> *Veja para onde vai. Decida onde sobra.* / *See where it goes. Spot where to save.*

Aplicativo mobile-first (Web App / PWA + Android via Capacitor) de controle financeiro pessoal e empresarial, bilíngue (**PT-BR / EN**), com foco em lançamento rápido, clareza analítica e economia prática.

## Principais Recursos

- **Múltiplos Perfis (Pessoal e Empresarial):** crie e alterne entre vários perfis (cada um com seu nome, tipo, moeda, teto mensal e histórico 100% isolado no dispositivo).
- **Fluxo Financeiro Completo:** controle **Receitas**, **Despesas**, **Investimentos (aplicações)** e veja o **Saldo do mês** (`Receitas − Despesas − Investimentos`) e a **Taxa investida (%)**.
- **Lançamento Rápido (`+`):** valor focado com `tabular-nums`, grade fixa `2×4` de categorias, atalhos de **contas específicas** (*Luz, Água, Internet, Consórcio, Mensalidade, Aluguel, Condomínio, Celular*), sugestões de notas recentes, tag *Evitável* e regra **Repetir todo mês**.
- **Scanner de Cupom, Conta e Nota Fiscal:** OCR local no navegador (`tesseract.js`) + extrator inteligente de valor total, data, categoria e descrição (incluindo exemplos de teste rápido para *Cupom Mercado* e *Conta de luz*).
- **4 Gráficos Estratégicos Interativos:**
  1. **Rosca (Donut)** com maior despesa destacada em coral e filtro ao toque.
  2. **Barras Horizontais Comparativas** (mês atual vs. média dos últimos 3 meses).
  3. **Curva de Ritmo Diário (Burn Rate)** com projeção de fechamento frente ao teto.
  4. **Efeito Formiga** (frequência × impacto mensal e anual).
- **Radar de Economia (*Onde Economizar*):** 4 regras determinísticas locais sem custo de IA paga (desvio de média, efeito formiga, concentração e projeção de estouro de teto).
- **Modo Claro e Escuro + Backup Local:** exportação **CSV**, backup/restauração **JSON** e alternância instantânea entre **PT-BR (`R$`)** e **EN (`$`)**.

## Desenvolvimento Web

```bash
npm install
npm run dev
```

## Build de Produção & Android (Capacitor)

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

O APK de debug é gerado em `android/app/build/outputs/apk/debug/app-debug.apk`.

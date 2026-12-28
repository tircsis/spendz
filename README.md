# SpendZ: Expense Tracker / Controle de Gastos

> *See where it goes. Spot where to save.* / *Veja para onde vai. Decida onde sobra.*

Aplicativo mobile-first (**Web App / PWA + Android via Capacitor**) de controle financeiro **pessoal e empresarial**, global em **9 idiomas** e **52 moedas locais**, preparado para **Google AdMob** e publicação na **Google Play Store (`.aab`)**.

## Principais Recursos

- **9 Idiomas Completos (com RTL para Árabe):** Português (`pt-BR`), English (`en-US`), Español (`es-ES`), Français (`fr-FR`), Deutsch (`de-DE`), 日本語 (`ja-JP`), हिन्दी (`hi-IN`), العربية (`ar-SA`, RTL) e Русский (`ru-RU`).
- **52 Moedas Locais por Nação:** detecção automática por país/região (ex.: `BRL`, `USD`, `EUR`, `GBP`, `MXN`, `ARS`, `COP`, `CLP`, `PEN`, `CAD`, `AUD`, `CHF`, `AOA`, `MZN`, `CVE`, `JPY`, `INR`, `SAR`, `AED`, `EGP`, `QAR`, `KWD`, `MAD`, `RUB`, `KZT`, `BYN`, `UAH`, `XOF`, `XAF`, `ZAR`, `NGN`, `CNY`, `KRW`, etc.).
- **Múltiplos Perfis (Pessoal e Empresarial):** perfis isolados localmente por dispositivo.
- **Fluxo Completo + Saldo Real:** **Receitas**, **Despesas**, **Investimentos**, **Saldo do mês** e **Taxa investida (%)**.
- **Lançamento Rápido (`+`):** atalhos para contas específicas (*Luz, Água, Internet, Consórcio, Mensalidade, Aluguel, Condomínio, Celular*), recorrência mensal e status **Pago / Não pago**.
- **Push Notifications de Vencimento:** plugin nativo Android (`BillReminderPlugin`) agendando alerta para as 09h na data marcada.
- **4 Gráficos Interativos + Radar de Economia:** Rosca (Donut), Barras Comparativas (mês vs. média 3m), Burn Rate diário e Efeito Formiga.
- **Extrato por Mês e Ordenação:** filtro mensal ou *Todos os meses*, ordenação por **Data** ou **Valor** (crescente/decrescente), com **Receitas** sempre no topo por padrão.
- **Scanner de Cupom / Conta (Beta):** plugin nativo Android (`ReceiptCameraPlugin`) para câmera/galeria + OCR local (`tesseract.js`).
- **Pronto para Google AdMob:** `src/lib/ads.ts`, `AdBannerSlot.tsx`, `SpendZAdsPlugin.java`, `public/app-ads.txt`, `public/privacy.html` e guia completo em [PLAY_STORE_KIT.md](PLAY_STORE_KIT.md).

## Desenvolvimento e Builds

```bash
npm install
npm run dev          # Web / PWA dev server
npm run build        # Build de produção web
npx cap sync android # Sincronizar assets com o Android
```

### Gerar APK (testes) e AAB assinado (Google Play)

```bash
cd android
./gradlew assembleDebug    # Gera app-debug.apk
./gradlew bundleRelease    # Gera app-release.aab assinado (requer keystore.properties)
```

Consulte [PLAY_STORE_KIT.md](PLAY_STORE_KIT.md) para todos os textos da Google Play Store nos 9 idiomas, respostas de Segurança dos Dados, configuração do AdMob e checklist de publicação.

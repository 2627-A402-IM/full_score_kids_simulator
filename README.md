# Between Generations / 兩代之間

A bilingual, browser-only life simulation about generational pressures in Hong Kong and major Mainland Chinese cities. Choose your own cohort to experience the other cohort's life. Progress and the last completed run are stored on your device.

## Run locally

Requires Node.js 24 or newer.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

## Enable GitHub Pages

1. Push the project to the repository's `main` branch.
2. Open the repository **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**. The deployment workflow runs on pushes to `main` and can also be started manually.

## About the model

The gameplay series in `src/data/eraData.json` are illustrative **modeled estimates**, not official time series or claims of exact historical values. The separately labeled official 2024 reference figures link to their published sources and are not directly used in gameplay. The named statistical bodies provide context for further research; each metric carries its own source description and confidence tag. Data after 2026 holds the 2026 assumptions constant and is not a forecast. Indices, probability checks and comparison cards are simplified gameplay models, not financial advice or a prediction of any individual's life.

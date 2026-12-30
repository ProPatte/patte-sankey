# patte

A standalone React application for creating interactive Sankey diagrams of monthly income and expenses.

## Getting started

```bash
npm install
npm run dev
```

The app is then available at `http://localhost:5173`.

## Features

- Income and expenses with renameable positions and amounts; new positions automatically open title editing
- Drag-and-drop sorting by entire row or handle, including touch/pointer support and arrow-key sorting
- Move subpositions between expense categories with automatic total recalculation
- Two-level expense categories with automatic subtotals
- Sankey diagram with euro and percent views, including budget, total expenses, and remaining balance in the chart
- 12 preset colors with immediate live-preview updates
- Custom chart height and live preview
- Totals, percentages, and balance for income and expenses
- Named local drafts for saving, loading, and deleting configurations
- JSON export and import for current data and all drafts
- Permalink sharing with a copy fallback
- PNG, JPEG, and SVG export through the diagram's hamburger menu
- Local browser storage with light and dark themes
- Responsive layout for desktop and mobile
- English is the default language, with German optional; user-entered names remain unchanged

## Screenshots

The screenshots below use fictional demo data only.

![Dashboard with a Sankey diagram, totals, and expense breakdown](docs/screenshots/dashboard.png)

![Named drafts and JSON backup manager](docs/screenshots/drafts.png)

## Privacy

Inputs are stored only locally in the browser. No personal financial data is intended for publication. Local exports, screenshots, `.env` files, and logs are excluded via `.gitignore`.

## Production build

```bash
npm run build
npm run preview
```

patte is a local Sankey calculator and does not provide financial advice.

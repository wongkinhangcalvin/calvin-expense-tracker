# Calvin's Expense Tracker (V7)

## Run locally

```cmd
npm install
npm run dev
```

## Build for Azure

```cmd
npm run build
```

Upload the contents of `dist/` to the **same** Azure Static Web App address as before.

## Storage

Data is stored in the browser's localStorage under `expense-tracker-v6-final`
(the key is intentionally unchanged so existing records are kept).
On first launch, V7 saves an untouched copy of the old data under
`expense-tracker-pre-v7-snapshot` (downloadable from Settings > Data backup).

## Project files

- `src/App.jsx` - screens (Expenses, Dashboard, Settings)
- `src/lib/data.js` - data model, migration, calculations, description clean-up rules
- `src/components/Charts.jsx` - pie chart and line chart

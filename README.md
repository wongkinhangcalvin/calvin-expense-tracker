# Calvin's Expense Tracker (V7.1)

## Deploy (GitHub Pages - automatic)

1. Repo **Settings > Pages > Source: GitHub Actions** (one time only).
2. Commit to the `main` branch. `.github/workflows/deploy.yml` builds and publishes the app automatically
   (see the **Actions** tab; wait for the green tick).
3. App address: `https://<your-github-name>.github.io/<repo-name>/`

`vite.config.js` uses relative paths (`base: "./"`), so the same code works for any repo name
and on Azure - no manual edits needed.

## Run locally

```cmd
npm install
npm run dev
```

## Storage

Data is stored in the browser's localStorage under `expense-tracker-v6-final` (unchanged, so existing
records are kept). Moving to a new web address starts empty: export a backup from the old address and
import it in the new one (Settings > Data backup).

## Project files

- `src/App.jsx` - screens (Expenses, Dashboard, Settings)
- `src/lib/data.js` - data model, migration, calculations, description clean-up rules
- `src/components/Charts.jsx` - pie chart and line chart
- `src/index.css` - styles, including iPhone date/month field fixes

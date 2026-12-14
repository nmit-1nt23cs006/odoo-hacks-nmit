# Campus Market
A campus essentials storefront built as an e-commerce demo for Odoo Hacks NMIT. Students can search and filter supplies, manage a bag, reserve available stock under a pickup name, and view a receipt with the amount due at pickup.

## Run on Windows, macOS or Linux
1. Install Node.js 24 LTS (or newer). Check with `node --version`.
2. Extract the entire ZIP. Open a terminal inside the folder containing `package.json`.
3. Run `node index.js`, then open http://localhost:3000. Stop with Ctrl+C.
4. To run again, use the same command. Runtime dependencies are included for offline use. From a Git checkout, install them with `npm ci` first. PowerShell users can run `npm.cmd ci`.

## Try the demo
Search for “grid”, add a notebook to the bag, enter a pickup name and select **Reserve for pickup**. The receipt lists quantities, prices in Indian rupees and the pickup reference. Reopen the bag to view the latest receipt on the same browser.

## Implementation
- Browser frontend with responsive HTML, CSS and JavaScript. Bag and latest receipt are stored in local browser storage.
- Express serves the storefront, product catalog and checkout API. Node's built-in SQLite driver persists stock and order records in `data/market.sqlite`.
- Checkout calculates totals from database prices, verifies all quantities in a transaction, and uses a request token to prevent duplicate orders on retry.
- Six example products are seeded on first launch. This local demo uses pay at pickup. No payment credentials, database service or environment file is required.
- `npm test` runs the integration test against an isolated in-memory database. `npm run dev` starts watch mode.
- For GitHub, commit the project sources and lockfile. The bundled packages and local order data are excluded by `.gitignore`.

## GitHub About
A campus essentials storefront built with Node.js, Express and SQLite. Students can search supplies, manage a shopping bag and reserve in-stock items for pickup.

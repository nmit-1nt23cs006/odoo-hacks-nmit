# Campus Market

**[Open the live store on Vercel](https://campus-market-nmit.vercel.app)** · [Storefront](public/index.html) · [Express API](index.js) · [Checkout tests](test/store.test.js)

Campus Market is a pay-at-pickup storefront for Odoo Hacks NMIT. Students can browse six campus essentials, compare prices, check stock and reserve items under a pickup name.

## Try the demo

1. Search for **grid** or filter by Stationery, Carry or Desk.
2. Add two grid notebooks and open **My bag**. The amount due should be ₹298.
3. Use a fictional name and choose **Reserve for pickup**. Reopen the bag to see the latest receipt.

This is a simulation. No payment or physical order is placed. The bag and latest receipt are saved in this browser. Use **Clear saved receipt** to remove the receipt.

## How pickup reservations work

```mermaid
flowchart TD
    A["Browse supplies and fill the bag"] --> B["Enter pickup name and submit order"]
    B --> C{"Valid order details?"}
    C -->|No| D["Show validation error"]
    C -->|Yes| E{"Checkout token in SQLite?"}
    E -->|Same order| F["Return saved receipt"]
    E -->|Different order| G["Reject conflicting request"]
    E -->|New token| H{"All items in stock?"}
    H -->|No| I["Roll back stock changes and show error"]
    H -->|Yes| J["Calculate total using server prices"]
    J --> K[("Commit stock changes and receipt in SQLite")]
    K --> L["Show pickup reference and amount due"]
    F --> L
    classDef success fill:#dcfce7,stroke:#15803d,color:#14532d
    classDef error fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    class L success
    class D,G,I error
```

If a student retries the same order after a connection drops, the server can return the original receipt without deducting stock twice. This works when both requests reach the same SQLite database.

## Run locally

Install Node.js 24 LTS or newer, then run

```bash
git clone https://github.com/nmit-1nt23cs006/odoo-hacks-nmit.git
cd odoo-hacks-nmit
npm ci
npm test
npm start
```

Open [localhost on port 3000](http://localhost:3000). Use `npm run dev` for watch mode.

## Checkout and storage

Express validates quantities and calculates totals using server prices. A SQLite transaction prevents partial orders. Repeating a checkout token with the same request returns the original receipt within the same database.

| Environment | Storage |
| --- | --- |
| Local | SQLite persists inventory and orders in `data/market.sqlite`. |
| Vercel | [Serverless handler](api/store.js) uses in-memory SQLite. Stock and order history can reset or differ between instances. A real store would need shared persistent storage. |

## GitHub About

[Live demo](https://campus-market-nmit.vercel.app) · Campus essentials storefront with a responsive catalog, bag and pickup reservations. Built with Node.js, Express and SQLite.

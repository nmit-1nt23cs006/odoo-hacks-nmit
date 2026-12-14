const express = require('express');
const { DatabaseSync } = require('node:sqlite');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const catalog = [
  ['notebook', 'Grid notebook', 'Stationery', 'A5 · 160 dotted pages', 149, 24, '📓'],
  ['tote', 'Everyday tote', 'Carry', 'Natural canvas · 12 L', 299, 16, '👜'],
  ['bottle', 'Steel flask', 'Desk', 'Brushed steel · 500 ml', 399, 12, '🧴'],
  ['pencils', 'Sketch pencils', 'Stationery', 'Graphite · set of 6', 89, 30, '✏️'],
  ['pouch', 'Zip pouch', 'Carry', 'Cotton twill · forest green', 179, 18, '👝'],
  ['mug', 'Studio mug', 'Desk', 'Glazed ceramic · 300 ml', 229, 10, '☕']
];

function createStore(filename) {
  const db = new DatabaseSync(filename);
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY, name TEXT, category TEXT, detail TEXT, price INTEGER,
      stock INTEGER CHECK(stock >= 0), icon TEXT
    );
    CREATE TABLE IF NOT EXISTS orders (
      token TEXT PRIMARY KEY, request TEXT NOT NULL, receipt TEXT NOT NULL
    );`);
  const seed = db.prepare('INSERT OR IGNORE INTO products VALUES (?,?,?,?,?,?,?)');
  for (const product of catalog) seed.run(...product);
  const app = express();
  app.use(express.json({limit: '12kb'}));
  app.use(express.static(path.join(__dirname, 'public')));
  app.get('/api/products', (req, res) => res.set('Cache-Control', 'no-store').json(db.prepare('SELECT * FROM products ORDER BY rowid').all()));
  app.post('/api/orders', (req, res) => {
    const { token, name, items } = req.body || {};
    if (typeof token !== 'string' || !/^[a-f0-9-]{36}$/i.test(token) ||
        typeof name !== 'string' || !name.trim() || name.trim().length > 60 ||
        !Array.isArray(items) || !items.length || items.length > catalog.length ||
        items.some(i => !i || typeof i.id !== 'string' || !Number.isInteger(i.qty) || i.qty < 1 || i.qty > 99) ||
        new Set(items.map(i => i.id)).size !== items.length) {
      return res.status(400).json({error: 'Enter a pickup name and valid item quantities.'});
    }
    const request = JSON.stringify([name.trim(), items.map(i => [i.id, i.qty]).sort()]);
    db.exec('BEGIN IMMEDIATE');
    try {
      const previous = db.prepare('SELECT * FROM orders WHERE token=?').get(token);
      if (previous) {
        db.exec('ROLLBACK');
        return previous.request === request ? res.json(JSON.parse(previous.receipt)) :
          res.status(409).json({error: 'This checkout reference was already used.'});
      }
      const lines = [];
      for (const {id, qty} of items) {
        const product = db.prepare('SELECT * FROM products WHERE id=?').get(id);
        if (!product || product.stock < qty) {
          db.exec('ROLLBACK');
          return res.status(409).json({error: (product?.name || 'Item') + ' is unavailable in that quantity.'});
        }
        db.prepare('UPDATE products SET stock=stock-? WHERE id=?').run(qty, id);
        lines.push({name: product.name, qty, price: product.price});
      }
      const receipt = {id: randomUUID(), name: name.trim(), lines, total: lines.reduce((sum, l) => sum + l.price * l.qty, 0)};
      db.prepare('INSERT INTO orders VALUES (?,?,?)').run(token, request, JSON.stringify(receipt));
      db.exec('COMMIT');
      res.status(201).json(receipt);
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  });
  app.use((error, req, res, next) => {
    if (!error.status || error.status >= 500) console.error(error.message);
    res.status(error.status || 500).json({error: error.status === 400 ? 'Invalid request body.' : 'Request could not be completed.'});
  });
  return {app, db};
}
if (require.main === module) {
  const dir = path.join(__dirname, 'data');
  fs.mkdirSync(dir, {recursive: true});
  const port = Number(process.env.PORT || 3000);
  createStore(path.join(dir, 'market.sqlite')).app.listen(port, '127.0.0.1', () => console.log('Campus Market at http://localhost:' + port));
}
module.exports = {createStore};

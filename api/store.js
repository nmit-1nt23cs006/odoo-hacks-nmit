// A serverless demo instance owns its SQLite connection. Local runs persist to disk.
module.exports = require('../index.js').createStore(':memory:').app;

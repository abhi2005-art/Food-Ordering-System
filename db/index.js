const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const seed = require('./seed');

const file = process.env.DB_FILE || path.join(__dirname, 'freshfare.sqlite');
const db = new DatabaseSync(file);
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
seed(db);

module.exports = db;

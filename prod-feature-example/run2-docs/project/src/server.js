import { loadConfig } from './config.js';
import { openDb } from './db.js';
import { createApp } from './app.js';
import { log } from './log.js';

const config = loadConfig();
const db = openDb(config.dbPath);
createApp(db, config).listen(config.port, () => log('started', { port: config.port }));

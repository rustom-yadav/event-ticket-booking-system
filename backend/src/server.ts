import { app } from './app.js';
import { loadEnv, readConfig } from './config.js';
import { connectDatabase } from './db.js';

loadEnv();

const config = readConfig();

await connectDatabase(config.mongodbUri);

app.listen(config.port);

import { resolve } from 'node:path';
import { createOpenCityApp } from './app.ts';
import { OpenCityDatabase } from './db.ts';
import { loadOrCreateSessionSecret, resolveRuntimeDataDir } from './security.ts';
const cwd = process.cwd();
const runtimeDataDir = resolveRuntimeDataDir();
const dbPath = process.env.OPENCITY_DB_PATH?.trim() || resolve(runtimeDataDir, 'opencity.sqlite');
const secretPath = process.env.OPENCITY_SESSION_SECRET_FILE?.trim() || resolve(runtimeDataDir, '.session-secret');
const distDir = resolve(cwd, 'dist');
const port = Number(process.env.API_PORT || process.env.PORT || 3000);
const host = process.env.HOST?.trim() || '0.0.0.0';
const db = new OpenCityDatabase(dbPath);
const sessionSecret = loadOrCreateSessionSecret(secretPath);
const server = createOpenCityApp({ db, sessionSecret, distDir });
server.listen(port, host, () => {
    console.log(`FreeCity backend listening on http://${host}:${port} (db: ${dbPath})`);
});
function shutdown() {
    server.close(() => {
        db.close();
        process.exit(0);
    });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');

function readText(relPath) {
    return readFileSync(join(root, relPath), 'utf8');
}

function walk(dir, predicate, acc = []) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name.startsWith('.') || entry.name === 'dist') continue;
        const full = join(dir, entry.name);
        if (entry.isDirectory()) walk(full, predicate, acc);
        else if (predicate(full)) acc.push(full);
    }
    return acc;
}

const srcFiles = walk(join(root, 'src'), (f) => /\.(ts|tsx)$/.test(f));
const srcLines = srcFiles.reduce((sum, f) => sum + readText(relative(root, f).replace(/\\/g, '/')).split('\n').length, 0);
const testFiles = srcFiles.filter((f) => /__tests__[\\/].*\.test\.tsx?$/.test(f));
const storeFiles = walk(join(root, 'src/store'), (f) => /\.ts$/.test(f));

const apiFiles = walk(join(root, 'api'), (f) => f.endsWith('.js') && !f.split(/[\\/]/).pop().startsWith('_'));
const endpoints = apiFiles.map((f) => {
    const rel = relative(root, f).replace(/\\/g, '/');
    const source = readText(rel);
    return { route: rel, shared: source.includes('runServerlessEndpoint'), bytes: statSync(f).size };
});
const unshared = endpoints.filter((e) => !e.shared);

console.log(JSON.stringify({
    srcModules: srcFiles.length,
    srcLines,
    testFiles: testFiles.length,
    storeModules: storeFiles.length,
    apiEndpoints: endpoints.length,
    divergentEndpoints: unshared.map((e) => e.route),
}, null, 2));

if (unshared.length > 0) process.exitCode = 1;

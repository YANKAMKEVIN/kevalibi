// Garde-fou perf mobile : le JS et le CSS initiaux restent légers, chaque illustration aussi.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dir = new URL('../dist/assets/', import.meta.url).pathname;
const LIMITS = { js: 140 * 1024, css: 60 * 1024, image: 260 * 1024 };
let fail = false;
let js = 0;
let css = 0;
for (const f of readdirSync(dir)) {
  const size = statSync(join(dir, f)).size;
  if (f.endsWith('.js')) js += size;
  else if (f.endsWith('.css')) css += size;
  else if (/\.(webp|jpg|png)$/.test(f) && size > LIMITS.image) {
    console.error(`✗ Image trop lourde : ${f} (${(size / 1024).toFixed(0)} Ko)`);
    fail = true;
  }
}
console.log(`JS ${(js / 1024).toFixed(1)} Ko · CSS ${(css / 1024).toFixed(1)} Ko`);
if (js > LIMITS.js) (fail = true), console.error('✗ JavaScript au-delà du budget');
if (css > LIMITS.css) (fail = true), console.error('✗ CSS au-delà du budget');
process.exit(fail ? 1 : 0);

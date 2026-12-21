import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDir = path.join(root, 'public');

const PUBLIC_FILES = [
  'index.html',
  'styles.css',
  'script.js',
  'assets/hero-rally.mp4',
  'assets/hero-rally-poster.jpg',
  'assets/perk-court-action.jpg',
  'admin/index.html',
  'admin/admin.css',
  'admin/admin.js'
];

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const relPath of PUBLIC_FILES) {
  const src = path.join(root, relPath);
  const dest = path.join(outDir, relPath);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required public asset: ${relPath}`);
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

console.log(`Build output prepared in public/ (${PUBLIC_FILES.length} static files).`);

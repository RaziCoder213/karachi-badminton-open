import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const jsFiles = [];
const allTrackedFiles = [];
const BINARY_EXTS = new Set(['.mp4', '.webm', '.mov', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.ico', '.woff2', '.woff']);

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.vercel' || entry.name === 'public') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else {
      allTrackedFiles.push(full);
      if (/\.(m?js)$/.test(entry.name)) jsFiles.push(full);
    }
  }
}

walk(root);

let failed = false;
for (const file of jsFiles) {
  const res = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (res.status !== 0) {
    console.error(`Syntax error in ${path.relative(root, file)}:\n${res.stderr}`);
    failed = true;
  }
}

// Validate JSON files
for (const jsonName of ['package.json', 'vercel.json']) {
  try {
    JSON.parse(fs.readFileSync(path.join(root, jsonName), 'utf8'));
  } catch (err) {
    console.error(`Invalid JSON in ${jsonName}:`, err.message);
    failed = true;
  }
}

// Zero-secret static scan (ensures no hardcoded service role keys, sb_secret/publishable keys, JWTs, or API tokens)
const secretPatterns = [
  /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,}/,
  /sb_secret_[A-Za-z0-9_-]{12,}/,
  /sb_publishable_[A-Za-z0-9_-]{12,}/,
  /sbp_[a-f0-9]{20,}/i,
  /re_[A-Za-z0-9]{24,}/,
  /ghp_[A-Za-z0-9]{20,}/,
  /-----BEGIN (RSA |EC )?PRIVATE KEY-----/
];

for (const file of allTrackedFiles) {
  if (path.basename(file) === 'check.mjs') continue;
  if (BINARY_EXTS.has(path.extname(file).toLowerCase())) continue;
  const content = fs.readFileSync(file, 'utf8');
  for (const pat of secretPatterns) {
    if (pat.test(content)) {
      console.error(`Potential hardcoded secret matched ${pat} in ${path.relative(root, file)}`);
      failed = true;
    }
  }
}

// Verify Vercel Hobby serverless function count stays <= 12
const apiFiles = jsFiles.filter(f => path.relative(root, f).startsWith('api' + path.sep));
if (apiFiles.length > 12) {
  console.error(`Too many Vercel serverless functions (${apiFiles.length} > 12 Hobby limit).`);
  failed = true;
}

if (failed) {
  process.exit(1);
}

console.log(`Check passed: ${jsFiles.length} JS modules syntax-verified, ${apiFiles.length} serverless functions (<= 12 limit), 0 secrets detected.`);

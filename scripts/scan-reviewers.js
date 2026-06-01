#!/usr/bin/env node
/**
 * scan-reviewers.js
 * Scans public/reviewers/ for PDF files and writes public/reviewers/manifest.json
 *
 * Usage:
 *   node scripts/scan-reviewers.js           # run once
 *   node scripts/scan-reviewers.js --watch   # watch for changes
 */

import fs   from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const REVIEWERS_DIR = path.join(__dirname, '..', 'public', 'reviewers');
const MANIFEST_PATH = path.join(REVIEWERS_DIR, 'manifest.json');

function formatSize(bytes) {
  if (bytes < 1024)         return `${bytes} B`;
  if (bytes < 1024 * 1024)  return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function titleFromPath(filePath) {
  const name = path.basename(filePath, '.pdf');
  return name
    .replace(/^\d+[-_\s]*/, '')
    .replace(/[-_]+/g, ' ')
    .trim()
    .replace(/\b\w/g, c => c.toUpperCase());
}

function walkDir(dir, baseDir, results = []) {
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(fullPath, baseDir, results);
    } else if (entry.name.toLowerCase().endsWith('.pdf')) {
      const relPath  = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      const stat     = fs.statSync(fullPath);
      const jsonPath = fullPath.replace(/\.pdf$/i, '.json');
      const hasJson  = fs.existsSync(jsonPath);
      let questionCount = 0;
      if (hasJson) {
        try {
          const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
          const arr = Array.isArray(raw)
            ? raw
            : Array.isArray(raw?.problems)
            ? raw.problems
            : [];
          questionCount = arr.length;
        } catch {}
      }
      results.push({
        path:          relPath,
        title:         titleFromPath(entry.name),
        size:          stat.size,
        sizeLabel:     formatSize(stat.size),
        modifiedAt:    stat.mtime.toISOString(),
        hasQuestions:  hasJson,
        questionCount,
      });
    }
  }
  return results;
}

function scan() {
  const files = walkDir(REVIEWERS_DIR, REVIEWERS_DIR);
  const manifest = {
    generatedAt: new Date().toISOString(),
    count:       files.length,
    files,
  };
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
  console.log(`[scan-reviewers] ${files.length} PDF(s) found → manifest.json`);
  files.forEach(f => {
    const qs = f.questionCount ? ` (${f.questionCount} Qs)` : ' (no questions yet)';
    console.log(`  · ${f.path}${qs}`);
  });
  if (files.length === 0) {
    console.log('  (drop PDF files into public/reviewers/ then run this again)');
  }
}

scan();

if (process.argv.includes('--watch')) {
  console.log('[scan-reviewers] Watching for changes…');
  let debounce;
  fs.watch(REVIEWERS_DIR, { recursive: true }, (event, filename) => {
    if (!filename || filename === 'manifest.json') return;
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      console.log(`[scan-reviewers] Change detected: ${filename}`);
      scan();
    }, 400);
  });
}

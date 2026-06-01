import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REVIEWERS_DIR = path.join(__dirname, 'public', 'reviewers');
const MANIFEST_PATH = path.join(REVIEWERS_DIR, 'manifest.json');

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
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

function walkReviewers(dir, baseDir, results = []) {
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkReviewers(fullPath, baseDir, results);
      continue;
    }
    if (!entry.name.toLowerCase().endsWith('.pdf')) continue;

    const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
    const stat = fs.statSync(fullPath);
    const jsonPath = fullPath.replace(/\.pdf$/i, '.json');
    let questionCount = 0;

    if (fs.existsSync(jsonPath)) {
      try {
        const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
        const arr = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.problems)
          ? raw.problems
          : [];
        questionCount = arr.length;
      } catch {
        questionCount = 0;
      }
    }

    results.push({
      path: relPath,
      title: titleFromPath(entry.name),
      size: stat.size,
      sizeLabel: formatSize(stat.size),
      modifiedAt: stat.mtime.toISOString(),
      hasQuestions: questionCount > 0,
      questionCount,
    });
  }

  return results;
}

function scanReviewers() {
  fs.mkdirSync(REVIEWERS_DIR, { recursive: true });
  const files = walkReviewers(REVIEWERS_DIR, REVIEWERS_DIR);
  const manifest = {
    generatedAt: new Date().toISOString(),
    count: files.length,
    files,
  };
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
  return manifest;
}

function reviewerScannerPlugin() {
  return {
    name: 'reviewer-scanner',
    configureServer(server) {
      server.middlewares.use('/api/scan-reviewers', (req, res) => {
        if (!['GET', 'POST'].includes(req.method || '')) {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        try {
          const manifest = scanReviewers();
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true, ...manifest }));
        } catch (error) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: error?.message || 'Could not scan reviewers.' }));
        }
      });

      scanReviewers();

      let debounce;
      const watcher = fs.existsSync(REVIEWERS_DIR)
        ? fs.watch(REVIEWERS_DIR, { recursive: true }, (_event, filename) => {
            if (!filename || filename === 'manifest.json') return;
            clearTimeout(debounce);
            debounce = setTimeout(() => {
              try {
                scanReviewers();
              } catch (error) {
                server.config.logger.warn(error?.message || 'Could not scan reviewers.');
              }
            }, 350);
          })
        : null;

      server.httpServer?.once('close', () => {
        clearTimeout(debounce);
        watcher?.close();
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), reviewerScannerPlugin()],
});

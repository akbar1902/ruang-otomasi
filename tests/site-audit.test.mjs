import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');

function collectHtmlFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...collectHtmlFiles(full));
    else if (entry.name.endsWith('.html')) results.push(full);
  }
  return results;
}

function relativeLuminance(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((idx) => parseInt(hex.slice(idx, idx + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test('built site has all expected pages, zero broken local assets, and zero institutional branding', () => {
  assert.ok(fs.existsSync(DIST_DIR), 'dist/ directory must exist (run npm run build first)');
  const htmlFiles = collectHtmlFiles(DIST_DIR);
  assert.ok(htmlFiles.length >= 6, `Expected >=6 HTML pages, got ${htmlFiles.length}`);

  const expectedPages = [
    'index.html',
    '404.html',
    path.join('tentang', 'index.html'),
    path.join('aplikasi', 'otomasi-brs', 'index.html'),
    path.join('aplikasi', 'otomasi-kcda', 'index.html'),
    path.join('aplikasi', 'otomasi-podes', 'index.html')
  ];
  for (const rel of expectedPages) {
    assert.ok(fs.existsSync(path.join(DIST_DIR, rel)), `Missing built page: ${rel}`);
  }

  const forbidden = [
    /\bBPS\b/i,
    /Belitung/i,
    /Tanjung\s*Pandan/i,
    /Membalong/i,
    /Selat\s*Nasik/i,
    /bps\.go\.id/i,
    /Lorem\s+ipsum/i,
    /siap\s+edar/i,
    /\bluring\b/i
  ];

  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    const rel = path.relative(DIST_DIR, file);

    for (const pattern of forbidden) {
      assert.equal(
        pattern.test(html),
        false,
        `Forbidden institutional/placeholder text ${pattern} found in ${rel}`
      );
    }

    const refs = [...html.matchAll(/(?:src|href)="(\/[^"#?]*)"/g)].map((m) => m[1]);
    for (const ref of refs) {
      const target = ref.endsWith('/')
        ? path.join(DIST_DIR, ref, 'index.html')
        : path.join(DIST_DIR, ref);
      assert.ok(fs.existsSync(target), `Broken local reference ${ref} in ${rel}`);
    }
  }
});

test('Light and Dark palette token pairs satisfy WCAG 2.2 AA (>= 4.5:1)', () => {
  const pairs = [
    ['Light tinta / kanvas', '#181816', '#EFEFED', 4.5],
    ['Light sekunder / permukaan', '#52504B', '#FFFFFF', 4.5],
    ['Light redup / permukaan', '#696760', '#FFFFFF', 4.5],
    ['Light redup / kanvas', '#696760', '#EFEFED', 4.5],
    ['Light aksen / putih', '#C24610', '#FFFFFF', 4.5],
    ['Light aksen-tinta / kanvas', '#B03E0D', '#EFEFED', 4.5],
    ['Dark tinta / kanvas', '#F2F1EC', '#121210', 4.5],
    ['Dark sekunder / permukaan', '#B4B2AA', '#1C1C19', 4.5],
    ['Dark redup / permukaan', '#96948C', '#1C1C19', 4.5],
    ['Dark aksen / tinta-di-aksen', '#EC6B2F', '#161614', 4.5],
    ['Dark aksen-tinta / permukaan', '#F68D58', '#1C1C19', 4.5]
  ];

  for (const [label, fg, bg, min] of pairs) {
    const ratio = contrastRatio(fg, bg);
    assert.ok(ratio >= min, `${label} contrast ${ratio.toFixed(2)}:1 is below ${min}:1`);
  }
});

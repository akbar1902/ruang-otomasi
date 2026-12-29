import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyAsset,
  cleanVersion,
  formatDateId,
  formatFileSize,
  normalizeReleases,
  parseReleaseNotes,
  parseRepoSlug
} from '../src/lib/github-releases.mjs';
import { handleReleasesRequest } from '../netlify/functions/releases.mjs';

test('parseRepoSlug handles full GitHub URLs and shorthand slugs', () => {
  const fromUrl = parseRepoSlug('https://github.com/akbar1902/otomasi-brs/');
  assert.equal(fromUrl.owner, 'akbar1902');
  assert.equal(fromUrl.repo, 'otomasi-brs');
  assert.equal(fromUrl.fullName, 'akbar1902/otomasi-brs');
  assert.equal(fromUrl.latestReleasePageUrl, 'https://github.com/akbar1902/otomasi-brs/releases/latest');

  const fromGit = parseRepoSlug('https://github.com/akbar1902/otomasi-podes.git');
  assert.equal(fromGit.fullName, 'akbar1902/otomasi-podes');

  const fromShort = parseRepoSlug('akbar1902/otomasi-kda');
  assert.equal(fromShort.repoUrl, 'https://github.com/akbar1902/otomasi-kda');

  assert.throws(() => parseRepoSlug('not-a-repo'));
});

test('classifyAsset prioritizes Windows Setup .exe over portable .zip and excludes checksums', () => {
  const exe = classifyAsset({
    name: 'Setup-Otomasi-Podes-2026.12.5.exe',
    browser_download_url: 'https://github.com/akbar1902/otomasi-podes/releases/download/v2026.12.5/Setup-Otomasi-Podes-2026.12.5.exe',
    size: 104438169
  });
  const zip = classifyAsset({
    name: 'Otomasi.Podes.2026.12.5.portabel.zip',
    browser_download_url: 'https://github.com/akbar1902/otomasi-podes/releases/download/v2026.12.5/Otomasi.Podes.2026.12.5.portabel.zip',
    size: 94266982
  });
  const sha = classifyAsset({
    name: 'SHA256SUMS.txt',
    browser_download_url: 'https://github.com/akbar1902/otomasi-podes/releases/download/v2026.12.5/SHA256SUMS.txt',
    size: 128
  });

  assert.equal(exe.kind, 'installer');
  assert.equal(exe.isDownloadableInstaller, true);
  assert.equal(zip.kind, 'portable');
  assert.equal(zip.isDownloadableInstaller, true);
  assert.ok(exe.priority < zip.priority);
  assert.equal(sha.kind, 'checksum');
  assert.equal(sha.isDownloadableInstaller, false);
});

test('normalizeReleases skips drafts, prioritizes setup .exe, and keeps multi-asset options', () => {
  const repoInfo = parseRepoSlug('https://github.com/akbar1902/otomasi-podes');
  const normalized = normalizeReleases(
    [
      {
        tag_name: 'v2026.12.99-draft',
        draft: true,
        prerelease: false,
        assets: []
      },
      {
        tag_name: 'v2026.12.5',
        name: 'Otomasi Podes v2026.12.5',
        draft: false,
        prerelease: false,
        published_at: '2026-12-27T15:52:07Z',
        html_url: 'https://github.com/akbar1902/otomasi-podes/releases/tag/v2026.12.5',
        body: 'Pembaruan:\n- Perbaikan **tampilan** `B5`\n- Penyelarasan ikon',
        assets: [
          {
            name: 'SHA256SUMS.txt',
            browser_download_url: 'https://github.com/akbar1902/otomasi-podes/releases/download/v2026.12.5/SHA256SUMS.txt',
            size: 200
          },
          {
            name: 'Otomasi.Podes.2026.12.5.portabel.zip',
            browser_download_url: 'https://github.com/akbar1902/otomasi-podes/releases/download/v2026.12.5/Otomasi.Podes.2026.12.5.portabel.zip',
            size: 94000000
          },
          {
            name: 'Setup-Otomasi-Podes-2026.12.5.exe',
            browser_download_url: 'https://github.com/akbar1902/otomasi-podes/releases/download/v2026.12.5/Setup-Otomasi-Podes-2026.12.5.exe',
            size: 104438169
          }
        ]
      }
    ],
    repoInfo
  );

  assert.equal(normalized.status, 'ready');
  assert.equal(normalized.latest.tag, 'v2026.12.5');
  assert.equal(normalized.latest.version, '2026.12.5');
  assert.equal(normalized.latest.primaryAsset.name, 'Setup-Otomasi-Podes-2026.12.5.exe');
  assert.equal(normalized.latest.assets.length, 2);
  assert.equal(normalized.latest.notes.length, 2);
  assert.equal(normalized.latest.notes[1].type, 'list');
  assert.deepEqual(normalized.latest.notes[1].items, [
    'Perbaikan tampilan B5',
    'Penyelarasan ikon'
  ]);
});

test('normalizeReleases never invents fake data on empty or malformed payloads', () => {
  const repoInfo = parseRepoSlug('akbar1902/otomasi-brs');

  const emptyResult = normalizeReleases([], repoInfo);
  assert.equal(emptyResult.status, 'empty');
  assert.equal(emptyResult.latest, null);
  assert.equal(emptyResult.fallbackUrl, repoInfo.releasesPageUrl);

  const errorResult = normalizeReleases({ message: 'API rate limit exceeded' }, repoInfo);
  assert.equal(errorResult.status, 'error');
  assert.equal(errorResult.latest, null);
  assert.equal(errorResult.fallbackUrl, repoInfo.latestReleasePageUrl);
});

test('formatting helpers produce Indonesian-friendly labels', () => {
  assert.equal(cleanVersion('v2026.12.11'), '2026.12.11');
  assert.match(formatFileSize(94686413), /90,3 MB/);
  assert.match(formatDateId('2026-12-29T14:31:05Z'), /Desember 2026/);
  const notes = parseReleaseNotes('## Rilis Baru\n\n- Item satu\n- Item dua');
  assert.equal(notes[0].text, 'Rilis Baru');
  assert.equal(notes[1].items.length, 2);
});

test('Netlify releases function rejects unknown app slugs and handles rate limits cleanly', async () => {
  const notFound = await handleReleasesRequest(
    new Request('https://ruangotomasi.netlify.app/api/releases?app=tidak-ada')
  );
  assert.equal(notFound.status, 404);

  const rateLimitedFetch = async () => ({
    ok: false,
    status: 403,
    json: async () => ({ message: 'API rate limit exceeded' })
  });

  const rateRes = await handleReleasesRequest(
    new Request('https://ruangotomasi.netlify.app/api/releases?app=otomasi-brs'),
    rateLimitedFetch
  );
  assert.equal(rateRes.status, 200);
  const body = await rateRes.json();
  assert.equal(body.app.status, 'error');
  assert.equal(body.app.code, 'rate_limited');
  assert.equal(body.app.latest, null);
  assert.equal(body.app.fallbackUrl, 'https://github.com/akbar1902/otomasi-brs/releases/latest');
});

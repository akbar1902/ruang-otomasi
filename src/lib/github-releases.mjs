/**
 * Pure utilities for parsing GitHub repository URLs, normalizing GitHub Releases API payloads,
 * prioritizing desktop installer assets, and safely structuring release notes.
 * Shared across the static site, Netlify Function, browser client, and unit tests.
 */

const CHECKSUM_PATTERNS = [
  /\.sha256$/i,
  /\.sha512$/i,
  /\.md5$/i,
  /\.sig$/i,
  /\.asc$/i,
  /\.txt$/i,
  /\.yml$/i,
  /\.yaml$/i,
  /\.json$/i,
  /checksum/i,
  /sha256sums/i
];

/**
 * Parse either a full GitHub URL or an `owner/repo` string into normalized metadata.
 * @param {string} input
 */
export function parseRepoSlug(input) {
  const trimmed = String(input || '').trim().replace(/\/+$/, '').replace(/\.git$/i, '');
  let match = trimmed.match(/^https?:\/\/github\.com\/([^/\s]+)\/([^/\s]+)$/i);
  if (!match) {
    match = trimmed.match(/^([^/\s]+)\/([^/\s]+)$/);
  }
  if (!match) {
    throw new Error(`Format repositori GitHub tidak valid: "${input}"`);
  }

  const owner = match[1];
  const repo = match[2];
  const fullName = `${owner}/${repo}`;
  const repoUrl = `https://github.com/${fullName}`;

  return {
    owner,
    repo,
    fullName,
    repoUrl,
    releasesPageUrl: `${repoUrl}/releases`,
    latestReleasePageUrl: `${repoUrl}/releases/latest`,
    apiReleasesUrl: `https://api.github.com/repos/${fullName}/releases?per_page=6`
  };
}

/**
 * Format byte sizes in Indonesian number format (e.g., 90,3 MB).
 * @param {number} bytes
 */
export function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) {
    return '';
  }
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const decimals = unitIndex >= 2 ? 1 : 0;
  return `${value.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })} ${units[unitIndex]}`;
}

/**
 * Format ISO date string into readable Indonesian date (e.g., 29 Desember 2026).
 * @param {string | null | undefined} isoDate
 */
export function formatDateId(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

/**
 * Classify a GitHub release asset to determine installer priority and friendly Indonesian label.
 * @param {{ name?: string, browser_download_url?: string, size?: number, download_count?: number }} rawAsset
 */
export function classifyAsset(rawAsset) {
  const name = String(rawAsset?.name || '');
  const url = String(rawAsset?.browser_download_url || '');
  const size = Number(rawAsset?.size || 0);
  const lower = name.toLowerCase();

  if (!name || !url || !/^https?:\/\//i.test(url)) {
    return null;
  }

  const isChecksum = CHECKSUM_PATTERNS.some((pattern) => pattern.test(name));
  if (isChecksum) {
    return {
      name,
      url,
      size,
      sizeFormatted: formatFileSize(size),
      kind: 'checksum',
      label: 'Berkas verifikasi',
      shortLabel: 'Verifikasi',
      priority: 99,
      isDownloadableInstaller: false
    };
  }

  if (lower.endsWith('.exe')) {
    const isSetup = /setup|install|pemasang/i.test(lower);
    return {
      name,
      url,
      size,
      sizeFormatted: formatFileSize(size),
      kind: 'installer',
      label: isSetup ? 'Installer Windows (.exe)' : 'Aplikasi Windows (.exe)',
      shortLabel: 'Installer .exe',
      priority: isSetup ? 1 : 2,
      isDownloadableInstaller: true
    };
  }

  if (lower.endsWith('.msi')) {
    return {
      name,
      url,
      size,
      sizeFormatted: formatFileSize(size),
      kind: 'installer',
      label: 'Installer Windows (.msi)',
      shortLabel: 'Installer .msi',
      priority: 1,
      isDownloadableInstaller: true
    };
  }

  if (lower.endsWith('.zip') || lower.endsWith('.7z')) {
    const isPortable = /portabel|portable/i.test(lower);
    return {
      name,
      url,
      size,
      sizeFormatted: formatFileSize(size),
      kind: isPortable ? 'portable' : 'archive',
      label: isPortable ? 'Versi portabel (.zip)' : 'Arsip unduhan (.zip)',
      shortLabel: isPortable ? 'Portabel .zip' : 'Arsip .zip',
      priority: isPortable ? 3 : 4,
      isDownloadableInstaller: true
    };
  }

  if (/\.(dmg|pkg|appimage|deb|rpm)$/i.test(lower)) {
    const ext = lower.slice(lower.lastIndexOf('.'));
    return {
      name,
      url,
      size,
      sizeFormatted: formatFileSize(size),
      kind: 'installer',
      label: `Installer (${ext})`,
      shortLabel: `Installer ${ext}`,
      priority: 5,
      isDownloadableInstaller: true
    };
  }

  return {
    name,
    url,
    size,
    sizeFormatted: formatFileSize(size),
    kind: 'other',
    label: 'Berkas rilis',
    shortLabel: 'Berkas',
    priority: 10,
    isDownloadableInstaller: true
  };
}

/**
 * Clean simple Markdown emphasis tokens into plain readable text so release notes
 * can be rendered safely via textContent without raw HTML injection.
 * @param {string} line
 */
function stripInlineMarkdown(line) {
  return line
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parse a GitHub release markdown body into structured safe blocks.
 * @param {string | null | undefined} body
 */
export function parseReleaseNotes(body) {
  const raw = String(body || '').replace(/\r\n/g, '\n').trim();
  if (!raw) return [];

  const blocks = [];
  let currentList = null;

  for (const rawLine of raw.split('\n')) {
    const line = rawLine.trim();
    if (!line) {
      currentList = null;
      continue;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      const cleaned = stripInlineMarkdown(bulletMatch[1]);
      if (!cleaned) continue;
      if (!currentList) {
        currentList = { type: 'list', items: [] };
        blocks.push(currentList);
      }
      currentList.items.push(cleaned);
      continue;
    }

    currentList = null;
    const headingMatch = line.match(/^#{1,6}\s+(.+)$/);
    const text = stripInlineMarkdown(headingMatch ? headingMatch[1] : line);
    if (!text) continue;
    blocks.push({ type: 'paragraph', text });
  }

  return blocks;
}

/**
 * Clean version string by removing a leading 'v' or 'V'.
 * @param {string} tag
 */
export function cleanVersion(tag) {
  return String(tag || '').trim().replace(/^v/i, '');
}

/**
 * Normalize raw GitHub Releases API array into a predictable portal payload.
 * Never fabricates versions or links when data is missing.
 * @param {Array<any>} rawReleases
 * @param {ReturnType<typeof parseRepoSlug>} repoInfo
 */
export function normalizeReleases(rawReleases, repoInfo) {
  if (!Array.isArray(rawReleases)) {
    return {
      status: 'error',
      reason: 'Respons GitHub Releases tidak sesuai format.',
      repo: repoInfo.fullName,
      fallbackUrl: repoInfo.latestReleasePageUrl,
      releasesPageUrl: repoInfo.releasesPageUrl,
      latest: null,
      history: []
    };
  }

  const published = rawReleases.filter((item) => item && !item.draft);
  if (published.length === 0) {
    return {
      status: 'empty',
      reason: 'Belum ada rilis publik yang tersedia di repositori ini.',
      repo: repoInfo.fullName,
      fallbackUrl: repoInfo.releasesPageUrl,
      releasesPageUrl: repoInfo.releasesPageUrl,
      latest: null,
      history: []
    };
  }

  const normalizedList = published.slice(0, 6).map((rel) => {
    const tag = String(rel.tag_name || '').trim();
    const classified = (Array.isArray(rel.assets) ? rel.assets : [])
      .map(classifyAsset)
      .filter(Boolean)
      .sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));

    const downloadableAssets = classified.filter((asset) => asset.isDownloadableInstaller);
    const primaryAsset = downloadableAssets[0] || null;

    return {
      tag,
      version: cleanVersion(tag),
      name: String(rel.name || tag || '').trim(),
      publishedAt: rel.published_at || rel.created_at || null,
      publishedDateLabel: formatDateId(rel.published_at || rel.created_at),
      prerelease: Boolean(rel.prerelease),
      htmlUrl: String(rel.html_url || repoInfo.releasesPageUrl),
      notes: parseReleaseNotes(rel.body),
      primaryAsset,
      assets: downloadableAssets
    };
  });

  const latest = normalizedList.find((item) => !item.prerelease) || normalizedList[0];

  return {
    status: 'ready',
    repo: repoInfo.fullName,
    fallbackUrl: latest?.htmlUrl || repoInfo.latestReleasePageUrl,
    releasesPageUrl: repoInfo.releasesPageUrl,
    latest,
    history: normalizedList
  };
}

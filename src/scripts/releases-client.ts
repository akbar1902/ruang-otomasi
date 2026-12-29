import repositories from '../data/repositories.json';
import { normalizeReleases, parseRepoSlug } from '../lib/github-releases.mjs';

interface ReleaseAsset {
  name: string;
  url: string;
  size: number;
  sizeFormatted: string;
  kind: string;
  label: string;
  shortLabel: string;
  priority: number;
  isDownloadableInstaller: boolean;
}

interface ReleaseNoteBlock {
  type: 'paragraph' | 'list';
  text?: string;
  items?: string[];
}

interface ReleaseVersion {
  tag: string;
  version: string;
  name: string;
  publishedAt: string | null;
  publishedDateLabel: string;
  prerelease: boolean;
  htmlUrl: string;
  notes: ReleaseNoteBlock[];
  primaryAsset: ReleaseAsset | null;
  assets: ReleaseAsset[];
}

interface NormalizedAppRelease {
  slug: string;
  status: 'ready' | 'empty' | 'error';
  code?: string;
  reason?: string;
  repo: string;
  fallbackUrl: string;
  releasesPageUrl: string;
  latest: ReleaseVersion | null;
  history: ReleaseVersion[];
}

const CACHE_KEY = 'ah_releases_cache_v1';
const CACHE_TTL_MS = 10 * 60 * 1000;

const ICON_DOWNLOAD =
  '<svg class="ikon" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3a1.25 1.25 0 0 1 1.25 1.25v8.19l2.47-2.47a1.25 1.25 0 1 1 1.76 1.76l-4.6 4.6a1.25 1.25 0 0 1-1.76 0l-4.6-4.6a1.25 1.25 0 1 1 1.76-1.76l2.47 2.47V4.25A1.25 1.25 0 0 1 12 3ZM4.25 17.5A1.25 1.25 0 0 1 5.5 18.75v.5c0 .14.11.25.25.25h12.5c.14 0 .25-.11.25-.25v-.5a1.25 1.25 0 1 1 2.5 0v.5A2.75 2.75 0 0 1 18.25 22H5.75A2.75 2.75 0 0 1 3 19.25v-.5a1.25 1.25 0 0 1 1.25-1.25Z"/></svg>';

const ICON_EXTERNAL =
  '<svg class="ikon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14.25 3a1.25 1.25 0 1 0 0 2.5h2.48l-6.86 6.87a1.25 1.25 0 1 0 1.76 1.76l6.87-6.86v2.48a1.25 1.25 0 1 0 2.5 0v-5.5A1.25 1.25 0 0 0 19.75 3h-5.5ZM6.75 5A3.75 3.75 0 0 0 3 8.75v8.5A3.75 3.75 0 0 0 6.75 21h8.5A3.75 3.75 0 0 0 19 17.25v-3.5a1.25 1.25 0 1 0-2.5 0v3.5c0 .69-.56 1.25-1.25 1.25h-8.5c-.69 0-1.25-.56-1.25-1.25v-8.5c0-.69.56-1.25 1.25-1.25h3.5a1.25 1.25 0 1 0 0-2.5h-3.5Z"/></svg>';

const ICON_REFRESH =
  '<svg class="ikon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 4a8 8 0 0 1 6.32 3.1l1.18-1.18a1 1 0 0 1 1.7.7V11a1 1 0 0 1-1 1h-4.38a1 1 0 0 1-.7-1.7l1.39-1.4A5.5 5.5 0 1 0 17.2 14a1.25 1.25 0 1 1 2.34.88A8 8 0 1 1 12 4Z"/></svg>';

function readCache(): Record<string, NormalizedAppRelease> | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.savedAt !== 'number' || !parsed.apps) return null;
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) return null;
    return parsed.apps;
  } catch {
    return null;
  }
}

function writeCache(apps: Record<string, NormalizedAppRelease>): void {
  try {
    const hasAtLeastOneReady = Object.values(apps).some((item) => item?.status === 'ready');
    if (!hasAtLeastOneReady) return;
    localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), apps }));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

function clearCache(): void {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    // Ignore
  }
}

async function fetchDirectFromGitHub(slug: string, repoUrl: string): Promise<NormalizedAppRelease> {
  const repoInfo = parseRepoSlug(repoUrl);
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(repoInfo.apiReleasesUrl, {
      headers: {
        Accept: 'application/vnd.github+json'
      },
      signal: controller.signal
    });

    if (response.status === 403 || response.status === 429) {
      return {
        slug,
        status: 'error',
        code: 'rate_limited',
        reason: 'Batas permintaan GitHub sementara tercapai. Anda tetap dapat mengunduh dari halaman GitHub Releases.',
        repo: repoInfo.fullName,
        fallbackUrl: repoInfo.latestReleasePageUrl,
        releasesPageUrl: repoInfo.releasesPageUrl,
        latest: null,
        history: []
      };
    }

    if (!response.ok) {
      return {
        slug,
        status: 'error',
        code: `http_${response.status}`,
        reason: 'Informasi versi belum dapat dimuat dari GitHub saat ini.',
        repo: repoInfo.fullName,
        fallbackUrl: repoInfo.latestReleasePageUrl,
        releasesPageUrl: repoInfo.releasesPageUrl,
        latest: null,
        history: []
      };
    }

    const raw = await response.json();
    return {
      slug,
      ...(normalizeReleases(raw, repoInfo) as Omit<NormalizedAppRelease, 'slug'>)
    };
  } catch {
    return {
      slug,
      status: 'error',
      code: 'network_error',
      reason: 'Gagal menghubungi GitHub. Periksa koneksi internet atau unduh langsung dari halaman GitHub Releases.',
      repo: repoInfo.fullName,
      fallbackUrl: repoInfo.latestReleasePageUrl,
      releasesPageUrl: repoInfo.releasesPageUrl,
      latest: null,
      history: []
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function fetchViaNetlifyProxy(targetSlug?: string): Promise<Record<string, NormalizedAppRelease> | null> {
  const endpoint = targetSlug
    ? `/api/releases?app=${encodeURIComponent(targetSlug)}`
    : '/api/releases';

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 6500);

  try {
    const response = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });

    if (!response.ok) return null;
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;

    const payload = await response.json();
    if (targetSlug && payload?.app) {
      return { [targetSlug]: payload.app as NormalizedAppRelease };
    }
    if (payload?.apps && typeof payload.apps === 'object') {
      return payload.apps as Record<string, NormalizedAppRelease>;
    }
    return null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function loadReleases(slugs: string[], forceRefresh = false): Promise<Record<string, NormalizedAppRelease>> {
  if (!forceRefresh) {
    const cached = readCache();
    if (cached && slugs.every((slug) => cached[slug])) {
      return cached;
    }
  } else {
    clearCache();
  }

  const singleSlug = slugs.length === 1 ? slugs[0] : undefined;
  const fromProxy = await fetchViaNetlifyProxy(singleSlug);
  if (fromProxy && slugs.every((slug) => fromProxy[slug])) {
    const existing = readCache() || {};
    const merged = { ...existing, ...fromProxy };
    writeCache(merged);
    return merged;
  }

  const repoMap = repositories as Record<string, { repoUrl: string }>;
  const results = await Promise.all(
    slugs.map((slug) => {
      const entry = repoMap[slug];
      if (!entry) return null;
      return fetchDirectFromGitHub(slug, entry.repoUrl);
    })
  );

  const output: Record<string, NormalizedAppRelease> = { ...(readCache() || {}) };
  for (const item of results) {
    if (item) {
      output[item.slug] = item;
    }
  }
  writeCache(output);
  return output;
}

function setLoadingState(slugs: string[]): void {
  for (const slug of slugs) {
    document.querySelectorAll<HTMLElement>(`[data-hero-release="${slug}"]`).forEach((el) => {
      el.dataset.state = 'loading';
      el.textContent = 'Memuat versi…';
    });

    document.querySelectorAll<HTMLElement>(`[data-card-release="${slug}"]`).forEach((card) => {
      card.dataset.state = 'loading';
      const meta = card.querySelector<HTMLElement>('[data-release-meta]');
      if (meta) meta.textContent = 'Memeriksa versi terbaru…';
      const actionBox = card.querySelector<HTMLElement>('[data-release-actions]');
      if (actionBox) {
        const primary = actionBox.querySelector<HTMLAnchorElement>('[data-download-primary]');
        if (primary) {
          primary.setAttribute('aria-busy', 'true');
          const label = primary.querySelector<HTMLElement>('[data-btn-label]');
          if (label) label.textContent = 'Memeriksa rilis…';
        }
      }
      const extraBox = card.querySelector<HTMLElement>('[data-release-extra]');
      if (extraBox) {
        extraBox.hidden = true;
        extraBox.replaceChildren();
      }
    });

    document.querySelectorAll<HTMLElement>(`[data-detail-release="${slug}"]`).forEach((panel) => {
      panel.dataset.state = 'loading';
      const statusText = panel.querySelector<HTMLElement>('[data-detail-status]');
      if (statusText) statusText.textContent = 'Memeriksa rilis terbaru dari GitHub…';
    });
  }
}

function renderHeroDock(slug: string, data: NormalizedAppRelease): void {
  document.querySelectorAll<HTMLElement>(`[data-hero-release="${slug}"]`).forEach((el) => {
    if (data.status === 'ready' && data.latest) {
      el.dataset.state = 'ready';
      el.textContent = data.latest.tag;
    } else if (data.status === 'empty') {
      el.dataset.state = 'empty';
      el.textContent = 'Belum ada rilis';
    } else {
      el.dataset.state = 'error';
      el.textContent = 'Cek di GitHub';
    }
  });
}

function buildMultiAssetDisclosure(assets: ReleaseAsset[], compact: boolean): HTMLElement {
  const details = document.createElement('details');
  details.className = compact ? 'pilihan-berkas pilihan-berkas--kompak' : 'pilihan-berkas';

  const summary = document.createElement('summary');
  summary.className = 'pilihan-berkas__ringkas';
  summary.textContent = `Pilihan berkas lain (${assets.length - 1})`;
  details.appendChild(summary);

  const list = document.createElement('ul');
  list.className = 'pilihan-berkas__daftar';

  for (const asset of assets.slice(1)) {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.className = 'pilihan-berkas__tautan';
    link.href = asset.url;
    link.setAttribute('download', asset.name);
    link.rel = 'noopener noreferrer';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'pilihan-berkas__nama';
    titleSpan.textContent = asset.label;

    const metaSpan = document.createElement('span');
    metaSpan.className = 'pilihan-berkas__ukuran';
    metaSpan.textContent = asset.sizeFormatted || asset.name;

    link.append(titleSpan, metaSpan);
    li.appendChild(link);
    list.appendChild(li);
  }

  details.appendChild(list);
  return details;
}

function renderCatalogCard(slug: string, data: NormalizedAppRelease, onRetry: () => void): void {
  document.querySelectorAll<HTMLElement>(`[data-card-release="${slug}"]`).forEach((card) => {
    const meta = card.querySelector<HTMLElement>('[data-release-meta]');
    const primary = card.querySelector<HTMLAnchorElement>('[data-download-primary]');
    const extraBox = card.querySelector<HTMLElement>('[data-release-extra]');
    if (!meta || !primary || !extraBox) return;

    extraBox.replaceChildren();
    extraBox.hidden = true;
    primary.removeAttribute('aria-busy');

    if (data.status === 'ready' && data.latest) {
      card.dataset.state = 'ready';
      const rel = data.latest;
      const parts = [rel.tag];
      if (rel.publishedDateLabel) parts.push(rel.publishedDateLabel);
      if (rel.primaryAsset?.sizeFormatted) parts.push(rel.primaryAsset.sizeFormatted);

      meta.replaceChildren();
      const verSpan = document.createElement('span');
      verSpan.className = 'kartu-versi__tag';
      verSpan.textContent = rel.tag;
      meta.appendChild(verSpan);

      const subParts = parts.slice(1);
      if (subParts.length > 0) {
        const dateSpan = document.createElement('span');
        dateSpan.className = 'kartu-versi__meta';
        dateSpan.textContent = subParts.join(' — ');
        meta.appendChild(dateSpan);
      }

      if (rel.primaryAsset) {
        primary.href = rel.primaryAsset.url;
        primary.setAttribute('download', rel.primaryAsset.name);
        primary.removeAttribute('target');
        primary.rel = 'noopener noreferrer';
        primary.innerHTML = `${ICON_DOWNLOAD}<span data-btn-label>Unduh installer</span>`;
      } else {
        primary.href = rel.htmlUrl || data.fallbackUrl;
        primary.removeAttribute('download');
        primary.target = '_blank';
        primary.rel = 'noopener noreferrer';
        primary.innerHTML = `${ICON_EXTERNAL}<span data-btn-label>Buka GitHub Releases</span>`;
      }

      if (rel.assets.length > 1) {
        extraBox.appendChild(buildMultiAssetDisclosure(rel.assets, true));
        extraBox.hidden = false;
      }
      return;
    }

    card.dataset.state = data.status;
    meta.replaceChildren();
    const errText = document.createElement('span');
    errText.className = 'kartu-versi__galat';
    errText.textContent =
      data.status === 'empty'
        ? 'Belum ada berkas rilis publik'
        : 'Versi terbaru belum dapat dimuat';
    meta.appendChild(errText);

    primary.href = data.fallbackUrl;
    primary.removeAttribute('download');
    primary.target = '_blank';
    primary.rel = 'noopener noreferrer';
    primary.innerHTML = `${ICON_EXTERNAL}<span data-btn-label>Buka GitHub Releases</span>`;

    if (data.status === 'error') {
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'tombol-teks';
      retryBtn.innerHTML = `${ICON_REFRESH}<span>Coba muat ulang</span>`;
      retryBtn.addEventListener('click', onRetry);
      extraBox.appendChild(retryBtn);
      extraBox.hidden = false;
    }
  });
}

function renderDetailDownloadPanel(slug: string, data: NormalizedAppRelease, onRetry: () => void): void {
  document.querySelectorAll<HTMLElement>(`[data-detail-release="${slug}"]`).forEach((panel) => {
    const versionEl = panel.querySelector<HTMLElement>('[data-detail-version]');
    const dateEl = panel.querySelector<HTMLElement>('[data-detail-date]');
    const fileEl = panel.querySelector<HTMLElement>('[data-detail-file]');
    const statusEl = panel.querySelector<HTMLElement>('[data-detail-status]');
    const primaryBtn = panel.querySelector<HTMLAnchorElement>('[data-detail-download]');
    const assetsListEl = panel.querySelector<HTMLElement>('[data-detail-assets]');
    const errorBox = panel.querySelector<HTMLElement>('[data-detail-error]');

    if (!versionEl || !dateEl || !fileEl || !statusEl || !primaryBtn || !assetsListEl || !errorBox) return;

    errorBox.replaceChildren();
    errorBox.hidden = true;
    assetsListEl.replaceChildren();
    assetsListEl.hidden = true;
    primaryBtn.removeAttribute('aria-busy');

    if (data.status === 'ready' && data.latest) {
      const rel = data.latest;
      panel.dataset.state = 'ready';
      versionEl.textContent = rel.tag;
      dateEl.textContent = rel.publishedDateLabel || 'Tanggal rilis tersedia di GitHub';

      if (rel.primaryAsset) {
        fileEl.replaceChildren();
        const nameSpan = document.createElement('span');
        nameSpan.className = 'panel-unduh__nama-berkas';
        nameSpan.textContent = rel.primaryAsset.name;
        fileEl.appendChild(nameSpan);
        if (rel.primaryAsset.sizeFormatted) {
          const sizeSpan = document.createElement('span');
          sizeSpan.className = 'panel-unduh__ukuran';
          sizeSpan.textContent = rel.primaryAsset.sizeFormatted;
          fileEl.appendChild(sizeSpan);
        }
        fileEl.hidden = false;
        statusEl.textContent = `${rel.primaryAsset.label} — siap dipasang tanpa hak Administrator.`;

        primaryBtn.href = rel.primaryAsset.url;
        primaryBtn.setAttribute('download', rel.primaryAsset.name);
        primaryBtn.removeAttribute('target');
        primaryBtn.rel = 'noopener noreferrer';
        primaryBtn.innerHTML = `${ICON_DOWNLOAD}<span>Unduh ${rel.primaryAsset.shortLabel}</span>`;
      } else {
        fileEl.hidden = true;
        statusEl.textContent = 'Berkas installer belum terlampir pada rilis terbaru ini.';
        primaryBtn.href = rel.htmlUrl || data.fallbackUrl;
        primaryBtn.removeAttribute('download');
        primaryBtn.target = '_blank';
        primaryBtn.rel = 'noopener noreferrer';
        primaryBtn.innerHTML = `${ICON_EXTERNAL}<span>Buka halaman rilis di GitHub</span>`;
      }

      if (rel.assets.length > 1) {
        const heading = document.createElement('p');
        heading.className = 'panel-unduh__sublabel';
        heading.textContent = 'Pilihan berkas installer pada rilis ini';
        assetsListEl.appendChild(heading);

        const ul = document.createElement('ul');
        ul.className = 'daftar-berkas';
        for (const asset of rel.assets) {
          const li = document.createElement('li');
          const a = document.createElement('a');
          a.className = 'daftar-berkas__item';
          a.href = asset.url;
          a.setAttribute('download', asset.name);
          a.rel = 'noopener noreferrer';

          const left = document.createElement('span');
          left.className = 'daftar-berkas__info';

          const lbl = document.createElement('span');
          lbl.className = 'daftar-berkas__label';
          lbl.textContent = asset.label;

          const fname = document.createElement('code');
          fname.className = 'daftar-berkas__berkas';
          fname.textContent = asset.name;

          left.append(lbl, fname);

          const size = document.createElement('span');
          size.className = 'daftar-berkas__ukuran';
          size.textContent = asset.sizeFormatted || 'Unduh';

          a.append(left, size);
          li.appendChild(a);
          ul.appendChild(li);
        }
        assetsListEl.appendChild(ul);
        assetsListEl.hidden = false;
      }
      return;
    }

    panel.dataset.state = data.status;
    versionEl.textContent = 'Tidak tersedia';
    dateEl.textContent = '—';
    fileEl.hidden = true;
    statusEl.textContent =
      data.status === 'empty'
        ? 'Repositori ini belum memiliki rilis publik.'
        : 'Data rilis terbaru belum dapat diambil otomatis.';

    primaryBtn.href = data.fallbackUrl;
    primaryBtn.removeAttribute('download');
    primaryBtn.target = '_blank';
    primaryBtn.rel = 'noopener noreferrer';
    primaryBtn.innerHTML = `${ICON_EXTERNAL}<span>Buka GitHub Releases</span>`;

    const msg = document.createElement('p');
    msg.className = 'peringatan-galat__teks';
    msg.textContent = data.reason || 'Silakan buka halaman GitHub Releases untuk mengunduh versi terbaru.';
    errorBox.appendChild(msg);

    if (data.status === 'error') {
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'tombol tombol--sekunder tombol--kecil';
      retryBtn.innerHTML = `${ICON_REFRESH}<span>Coba muat ulang</span>`;
      retryBtn.addEventListener('click', onRetry);
      errorBox.appendChild(retryBtn);
    }
    errorBox.hidden = false;
  });
}

function renderChangelog(slug: string, data: NormalizedAppRelease, onRetry: () => void): void {
  document.querySelectorAll<HTMLElement>(`[data-changelog-release="${slug}"]`).forEach((container) => {
    container.replaceChildren();

    if (data.status === 'ready' && data.history.length > 0) {
      const list = document.createElement('ol');
      list.className = 'riwayat-daftar';

      data.history.forEach((rel, index) => {
        const li = document.createElement('li');
        li.className = 'riwayat-item';

        const header = document.createElement('div');
        header.className = 'riwayat-item__kepala';

        const tagWrap = document.createElement('div');
        tagWrap.className = 'riwayat-item__judul-grup';

        const tagEl = document.createElement('code');
        tagEl.className = 'riwayat-item__tag';
        tagEl.textContent = rel.tag;
        tagWrap.appendChild(tagEl);

        if (index === 0) {
          const latestBadge = document.createElement('span');
          latestBadge.className = 'lencana-aksen';
          latestBadge.textContent = 'Terbaru';
          tagWrap.appendChild(latestBadge);
        }

        const dateEl = document.createElement('time');
        dateEl.className = 'riwayat-item__tanggal';
        if (rel.publishedAt) dateEl.dateTime = rel.publishedAt;
        dateEl.textContent = rel.publishedDateLabel || 'Tanggal tidak tercatat';

        header.append(tagWrap, dateEl);
        li.appendChild(header);

        const bodyWrap = document.createElement('div');
        bodyWrap.className = 'riwayat-item__isi';

        if (rel.notes.length === 0) {
          const p = document.createElement('p');
          p.className = 'riwayat-item__kosong';
          p.textContent = 'Tidak ada catatan perubahan tertulis pada rilis ini.';
          bodyWrap.appendChild(p);
        } else {
          for (const block of rel.notes) {
            if (block.type === 'list' && block.items) {
              const ul = document.createElement('ul');
              ul.className = 'riwayat-item__poin';
              for (const itemText of block.items) {
                const bullet = document.createElement('li');
                bullet.textContent = itemText;
                ul.appendChild(bullet);
              }
              bodyWrap.appendChild(ul);
            } else if (block.text) {
              const p = document.createElement('p');
              p.textContent = block.text;
              bodyWrap.appendChild(p);
            }
          }
        }

        li.appendChild(bodyWrap);

        if (rel.assets.length > 0) {
          const footer = document.createElement('div');
          footer.className = 'riwayat-item__berkas';
          for (const asset of rel.assets) {
            const link = document.createElement('a');
            link.className = 'tautan-berkas';
            link.href = asset.url;
            link.setAttribute('download', asset.name);
            link.rel = 'noopener noreferrer';
            link.textContent = asset.sizeFormatted
              ? `${asset.name} (${asset.sizeFormatted})`
              : asset.name;
            footer.appendChild(link);
          }
          li.appendChild(footer);
        }

        list.appendChild(li);
      });

      container.appendChild(list);
      return;
    }

    const emptyBox = document.createElement('div');
    emptyBox.className = 'kotak-status';
    emptyBox.setAttribute('role', data.status === 'error' ? 'alert' : 'status');

    const p = document.createElement('p');
    p.textContent =
      data.status === 'empty'
        ? 'Belum ada riwayat pembaruan yang diterbitkan di GitHub Releases.'
        : data.reason || 'Riwayat pembaruan belum dapat dimuat dari GitHub.';
    emptyBox.appendChild(p);

    const actions = document.createElement('div');
    actions.className = 'kotak-status__aksi';

    const ghLink = document.createElement('a');
    ghLink.className = 'tombol tombol--sekunder tombol--kecil';
    ghLink.href = data.releasesPageUrl;
    ghLink.target = '_blank';
    ghLink.rel = 'noopener noreferrer';
    ghLink.innerHTML = `${ICON_EXTERNAL}<span>Lihat di GitHub Releases</span>`;
    actions.appendChild(ghLink);

    if (data.status === 'error') {
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'tombol tombol--sekunder tombol--kecil';
      retryBtn.innerHTML = `${ICON_REFRESH}<span>Coba muat ulang</span>`;
      retryBtn.addEventListener('click', onRetry);
      actions.appendChild(retryBtn);
    }

    emptyBox.appendChild(actions);
    container.appendChild(emptyBox);
  });
}

function collectPageSlugs(): string[] {
  const found = new Set<string>();
  const selectors = [
    '[data-hero-release]',
    '[data-card-release]',
    '[data-detail-release]',
    '[data-changelog-release]'
  ];
  for (const selector of selectors) {
    document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
      const slug =
        el.dataset.heroRelease ||
        el.dataset.cardRelease ||
        el.dataset.detailRelease ||
        el.dataset.changelogRelease;
      if (slug) found.add(slug);
    });
  }
  return Array.from(found);
}

export function initReleases(): void {
  const slugs = collectPageSlugs();
  if (slugs.length === 0) return;

  const run = async (forceRefresh = false) => {
    setLoadingState(slugs);
    const dataMap = await loadReleases(slugs, forceRefresh);
    const retry = () => {
      void run(true);
    };

    for (const slug of slugs) {
      const entry = dataMap[slug];
      if (!entry) continue;
      renderHeroDock(slug, entry);
      renderCatalogCard(slug, entry, retry);
      renderDetailDownloadPanel(slug, entry, retry);
      renderChangelog(slug, entry, retry);
    }
  };

  document.querySelectorAll<HTMLButtonElement>('[data-refresh-releases]').forEach((btn) => {
    btn.addEventListener('click', () => {
      void run(true);
    });
  });

  void run(false);
}

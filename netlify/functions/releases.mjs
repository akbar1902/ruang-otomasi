import { readFileSync } from 'node:fs';
import { normalizeReleases, parseRepoSlug } from '../../src/lib/github-releases.mjs';

const REPOSITORIES = JSON.parse(
  readFileSync(new URL('../../src/data/repositories.json', import.meta.url), 'utf-8')
);

function getGitHubToken() {
  if (typeof globalThis.Netlify?.env?.get === 'function') {
    return globalThis.Netlify.env.get('GITHUB_TOKEN') || '';
  }
  return process.env.GITHUB_TOKEN || '';
}

export async function fetchRepoReleases(slug, repoUrl, fetchImpl = fetch) {
  const repoInfo = parseRepoSlug(repoUrl);
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Ruang-Otomasi-Portal/1.0',
    'X-GitHub-Api-Version': '2022-11-28'
  };

  const token = getGitHubToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetchImpl(repoInfo.apiReleasesUrl, {
      headers,
      signal: controller.signal
    });

    if (response.status === 403 || response.status === 429) {
      return {
        slug,
        status: 'error',
        code: 'rate_limited',
        reason: 'Batas permintaan GitHub sementara tercapai. Anda tetap dapat mengunduh langsung dari halaman GitHub Releases.',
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
        reason: 'Informasi rilis belum dapat diambil dari GitHub saat ini.',
        repo: repoInfo.fullName,
        fallbackUrl: repoInfo.latestReleasePageUrl,
        releasesPageUrl: repoInfo.releasesPageUrl,
        latest: null,
        history: []
      };
    }

    const payload = await response.json();
    return {
      slug,
      ...normalizeReleases(payload, repoInfo)
    };
  } catch {
    return {
      slug,
      status: 'error',
      code: 'network_error',
      reason: 'Koneksi ke GitHub sedang terganggu. Gunakan tautan GitHub Releases untuk mengunduh.',
      repo: repoInfo.fullName,
      fallbackUrl: repoInfo.latestReleasePageUrl,
      releasesPageUrl: repoInfo.releasesPageUrl,
      latest: null,
      history: []
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function handleReleasesRequest(request, fetchImpl = fetch) {
  const url = new URL(request.url);
  const requestedSlug = url.searchParams.get('app');

  if (requestedSlug) {
    const entry = REPOSITORIES[requestedSlug];
    if (!entry) {
      return new Response(JSON.stringify({ error: 'Aplikasi tidak ditemukan.' }), {
        status: 404,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        }
      });
    }

    const result = await fetchRepoReleases(requestedSlug, entry.repoUrl, fetchImpl);
    const cdnCache =
      result.status === 'ready'
        ? 'public, s-maxage=900, stale-while-revalidate=3600'
        : 'public, s-maxage=60';

    return new Response(
      JSON.stringify({
        fetchedAt: new Date().toISOString(),
        app: result
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': result.status === 'ready' ? 'public, max-age=300' : 'no-store',
          'Netlify-CDN-Cache-Control': cdnCache
        }
      }
    );
  }

  const entries = Object.entries(REPOSITORIES);
  const results = await Promise.all(
    entries.map(([slug, config]) => fetchRepoReleases(slug, config.repoUrl, fetchImpl))
  );

  const apps = {};
  let allReady = true;
  for (const item of results) {
    apps[item.slug] = item;
    if (item.status !== 'ready') {
      allReady = false;
    }
  }

  return new Response(
    JSON.stringify({
      fetchedAt: new Date().toISOString(),
      apps
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': allReady ? 'public, max-age=300' : 'no-store',
        'Netlify-CDN-Cache-Control': allReady
          ? 'public, s-maxage=900, stale-while-revalidate=3600'
          : 'public, s-maxage=60'
      }
    }
  );
}

export default async (request) => handleReleasesRequest(request);

export const config = {
  path: '/api/releases',
  method: ['GET']
};

export type AppReleasePlatform = 'android' | 'windows';

export interface ResolvedAppRelease {
  platform: AppReleasePlatform;
  tagName: string;
  version: string;
  downloadUrl: string;
  fileName: string;
  publishedAt: string;
}

type GitHubAsset = {
  name?: unknown;
  browser_download_url?: unknown;
};

type GitHubRelease = {
  tag_name?: unknown;
  name?: unknown;
  body?: unknown;
  draft?: unknown;
  prerelease?: unknown;
  published_at?: unknown;
  assets?: GitHubAsset[];
};

type CachedReleases = {
  checkedAt: number;
  android: ResolvedAppRelease | null;
  windows: ResolvedAppRelease | null;
};

export const GITHUB_REPO = 'alaminsarkar-bsc/Mobile-book';
const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=50`;
const CACHE_KEY = 'unlocka2z_github_releases_v4';
const LAST_KNOWN_KEY = 'unlocka2z_github_releases_last_known_v1';
const CACHE_TTL_MS = 10 * 60 * 1000;

let inFlightPromise: Promise<CachedReleases | null> | null = null;

export function compareVersions(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const maxLen = Math.max(pa.length, pb.length);
  for (let i = 0; i < maxLen; i += 1) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function isManagedGitHubReleaseUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  return /^https:\/\/github\.com\/alaminsarkar-bsc\/Mobile-book\/releases\/download\/(?:android-latest|windows-latest|android-v|desktop-v)/i.test(
    trimmed
  );
}

function extractVersion(tag: string, name: string, body: string): string {
  const tagMatch = tag.match(/(?:android|desktop)-v([0-9]+(?:\.[0-9]+){1,3})/i);
  if (tagMatch?.[1]) return tagMatch[1];

  const parenMatch = name.match(/\(v?([0-9]+(?:\.[0-9]+){1,3})\)/i);
  if (parenMatch?.[1]) return parenMatch[1];

  const titleMatch = name.match(/\bv([0-9]+(?:\.[0-9]+){1,3})\b/i);
  if (titleMatch?.[1]) return titleMatch[1];

  const bodyMatch = body.match(/Version(?:\s+Name)?:\s*`?v?([0-9]+(?:\.[0-9]+){1,3})`?/i);
  if (bodyMatch?.[1]) return bodyMatch[1];

  return '';
}

function pickBestAsset(
  assets: GitHubAsset[] | undefined,
  platform: AppReleasePlatform
): { downloadUrl: string; fileName: string } | null {
  if (!Array.isArray(assets) || assets.length === 0) return null;

  const valid = assets.filter(
    (a): a is { name: string; browser_download_url: string } =>
      typeof a?.name === 'string' &&
      typeof a?.browser_download_url === 'string' &&
      a.browser_download_url.startsWith('https://')
  );
  if (valid.length === 0) return null;

  if (platform === 'android') {
    const versioned = valid.find(
      (a) =>
        a.name.toLowerCase().endsWith('.apk') &&
        /-v[0-9]+(?:\.[0-9]+)+/i.test(a.name)
    );
    const stable = valid.find(
      (a) => a.name.toLowerCase() === 'al-amin-hardware-academy.apk'
    );
    const anyApk = valid.find((a) => a.name.toLowerCase().endsWith('.apk'));
    const picked = versioned ?? stable ?? anyApk;
    return picked
      ? { downloadUrl: picked.browser_download_url, fileName: picked.name }
      : null;
  }

  const stable = valid.find(
    (a) => a.name.toLowerCase() === 'al-amin-hardware-academy-setup.exe'
  );
  const setup = valid.find(
    (a) =>
      a.name.toLowerCase().includes('setup') &&
      a.name.toLowerCase().endsWith('.exe')
  );
  const anyExe = valid.find((a) => a.name.toLowerCase().endsWith('.exe'));
  const picked = stable ?? setup ?? anyExe;
  return picked
    ? { downloadUrl: picked.browser_download_url, fileName: picked.name }
    : null;
}

function pickLatestForPlatform(
  releases: GitHubRelease[],
  platform: AppReleasePlatform
): ResolvedAppRelease | null {
  const versionPrefix = platform === 'android' ? 'android-v' : 'desktop-v';
  const legacyTag = platform === 'android' ? 'android-latest' : 'windows-latest';

  const candidates: Array<{ release: ResolvedAppRelease; isVersioned: boolean }> = [];

  for (const r of releases) {
    if (r.draft === true) continue;
    const tag = String(r.tag_name ?? '').trim();
    const isVersioned = tag.toLowerCase().startsWith(versionPrefix);
    const isLegacy = tag.toLowerCase() === legacyTag;
    if (!isVersioned && !isLegacy) continue;

    const asset = pickBestAsset(r.assets, platform);
    if (!asset) continue;

    const version = extractVersion(
      tag,
      String(r.name ?? ''),
      String(r.body ?? '')
    );
    if (!version) continue;

    candidates.push({
      isVersioned,
      release: {
        platform,
        tagName: tag,
        version,
        downloadUrl: asset.downloadUrl,
        fileName: asset.fileName,
        publishedAt: String(r.published_at ?? ''),
      },
    });
  }

  if (candidates.length === 0) return null;

  // Prefer immutable-safe versioned tags (android-v* / desktop-v*) over frozen legacy tags
  const versioned = candidates.filter((c) => c.isVersioned);
  const pool = versioned.length > 0 ? versioned : candidates;

  pool.sort((a, b) => {
    const cmp = compareVersions(b.release.version, a.release.version);
    if (cmp !== 0) return cmp;
    return b.release.publishedAt.localeCompare(a.release.publishedAt);
  });

  return pool[0]?.release ?? null;
}

function readCache(): CachedReleases | null {
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedReleases>;
    if (
      typeof parsed.checkedAt === 'number' &&
      Date.now() - parsed.checkedAt < CACHE_TTL_MS
    ) {
      return {
        checkedAt: parsed.checkedAt,
        android: parsed.android ?? null,
        windows: parsed.windows ?? null,
      };
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

function readLastKnown(): CachedReleases | null {
  try {
    const raw = window.localStorage.getItem(LAST_KNOWN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedReleases>;
    if (!parsed.android && !parsed.windows) return null;
    return {
      checkedAt: Number(parsed.checkedAt ?? 0),
      android: parsed.android ?? null,
      windows: parsed.windows ?? null,
    };
  } catch {
    return null;
  }
}

function writeCache(data: CachedReleases): void {
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(data));
    if (data.android || data.windows) {
      window.localStorage.setItem(LAST_KNOWN_KEY, JSON.stringify(data));
    }
  } catch {
    // Ignore storage error
  }
}

async function fetchAllLatestReleases(): Promise<CachedReleases | null> {
  if (typeof window === 'undefined') return null;
  const cached = readCache();
  if (cached) return cached;

  if (inFlightPromise) return inFlightPromise;

  inFlightPromise = fetch(RELEASES_API_URL, {
    headers: { Accept: 'application/vnd.github+json' },
  })
    .then(async (res) => {
      if (!res.ok) return readLastKnown();
      const json: unknown = await res.json();
      if (!Array.isArray(json)) return readLastKnown();
      const payload: CachedReleases = {
        checkedAt: Date.now(),
        android: pickLatestForPlatform(json as GitHubRelease[], 'android'),
        windows: pickLatestForPlatform(json as GitHubRelease[], 'windows'),
      };
      writeCache(payload);
      return payload;
    })
    .catch(() => readLastKnown())
    .finally(() => {
      inFlightPromise = null;
    });

  return inFlightPromise;
}

export async function fetchLatestAppRelease(
  platform: AppReleasePlatform
): Promise<ResolvedAppRelease | null> {
  const all = await fetchAllLatestReleases();
  return all ? all[platform] : null;
}

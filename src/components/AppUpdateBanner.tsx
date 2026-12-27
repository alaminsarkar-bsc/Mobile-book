import { useEffect, useState } from 'react';
import { ArrowUpCircle, Download, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface AppUpdateBannerProps {
  apkDownloadUrl?: string;
  exeDownloadUrl?: string;
}

type DetectedApp = {
  platform: 'android' | 'windows';
  version: string;
  releaseTag: 'android-latest' | 'windows-latest';
  assetName: string;
  fallbackUrl: string;
};

type CachedCheck = {
  checkedAt: number;
  latestVersion: string;
  downloadUrl: string;
};

const GITHUB_REPO = 'alaminsarkar-bsc/Mobile-book';
const CHECK_TTL_MS = 30 * 60 * 1000;
const CACHE_KEY_PREFIX = 'unlocka2z_app_update_cache_v1_';
const DISMISS_KEY_PREFIX = 'unlocka2z_app_update_dismiss_v1_';

function detectInstalledNativeApp(
  apkDownloadUrl: string,
  exeDownloadUrl: string
): DetectedApp | null {
  if (typeof navigator === 'undefined') return null;
  const ua = navigator.userAgent || '';

  const androidMatch = ua.match(/AlAminAcademyAndroid\/([0-9]+(?:\.[0-9]+){1,3})/i);
  if (androidMatch?.[1]) {
    return {
      platform: 'android',
      version: androidMatch[1],
      releaseTag: 'android-latest',
      assetName: 'Al-Amin-Hardware-Academy.apk',
      fallbackUrl:
        apkDownloadUrl ||
        `https://github.com/${GITHUB_REPO}/releases/download/android-latest/Al-Amin-Hardware-Academy.apk`,
    };
  }

  const desktopMatch = ua.match(
    /(?:AlAminAcademyDesktop|al-amin-hardware-academy-desktop)\/([0-9]+(?:\.[0-9]+){1,3})/i
  );
  if (desktopMatch?.[1]) {
    return {
      platform: 'windows',
      version: desktopMatch[1],
      releaseTag: 'windows-latest',
      assetName: 'Al-Amin-Hardware-Academy-Setup.exe',
      fallbackUrl:
        exeDownloadUrl ||
        `https://github.com/${GITHUB_REPO}/releases/download/windows-latest/Al-Amin-Hardware-Academy-Setup.exe`,
    };
  }

  return null;
}

function compareVersions(a: string, b: string): number {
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

function extractVersionFromRelease(name: string, body: string): string {
  const parenMatch = name.match(/\(v?([0-9]+(?:\.[0-9]+){1,3})\)/i);
  if (parenMatch?.[1]) return parenMatch[1];

  const titleMatch = name.match(/\bv([0-9]+(?:\.[0-9]+){1,3})\b/i);
  if (titleMatch?.[1]) return titleMatch[1];

  const bodyMatch = body.match(/Version(?:\s+Name)?:\s*`?v?([0-9]+(?:\.[0-9]+){1,3})`?/i);
  if (bodyMatch?.[1]) return bodyMatch[1];

  return '';
}

export function AppUpdateBanner({
  apkDownloadUrl = '',
  exeDownloadUrl = '',
}: AppUpdateBannerProps) {
  const { t } = useLanguage();
  const [updateInfo, setUpdateInfo] = useState<{
    platform: 'android' | 'windows';
    currentVersion: string;
    latestVersion: string;
    downloadUrl: string;
    fileName: string;
  } | null>(null);

  useEffect(() => {
    const detected = detectInstalledNativeApp(
      apkDownloadUrl.trim(),
      exeDownloadUrl.trim()
    );
    if (!detected) return;

    let cancelled = false;
    const cacheKey = `${CACHE_KEY_PREFIX}${detected.platform}`;
    const dismissKey = `${DISMISS_KEY_PREFIX}${detected.platform}`;

    const applyResult = (latestVersion: string, downloadUrl: string) => {
      if (cancelled || !latestVersion) return;
      if (compareVersions(latestVersion, detected.version) <= 0) return;
      try {
        if (window.sessionStorage.getItem(dismissKey) === latestVersion) return;
      } catch {
        // Ignore storage error
      }
      setUpdateInfo({
        platform: detected.platform,
        currentVersion: detected.version,
        latestVersion,
        downloadUrl: downloadUrl.startsWith('https://')
          ? downloadUrl
          : detected.fallbackUrl,
        fileName: detected.assetName,
      });
    };

    try {
      const rawCache = window.sessionStorage.getItem(cacheKey);
      if (rawCache) {
        const parsed = JSON.parse(rawCache) as Partial<CachedCheck>;
        if (
          typeof parsed.checkedAt === 'number' &&
          Date.now() - parsed.checkedAt < CHECK_TTL_MS &&
          typeof parsed.latestVersion === 'string' &&
          typeof parsed.downloadUrl === 'string'
        ) {
          applyResult(parsed.latestVersion, parsed.downloadUrl);
          return;
        }
      }
    } catch {
      // Ignore cache read error
    }

    const controller = new AbortController();
    const apiUrl = `https://api.github.com/repos/${GITHUB_REPO}/releases/tags/${detected.releaseTag}`;

    void fetch(apiUrl, {
      signal: controller.signal,
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((release: {
        name?: unknown;
        body?: unknown;
        assets?: Array<{ name?: unknown; browser_download_url?: unknown }>;
      } | null) => {
        if (!release || cancelled) return;
        const latestVersion = extractVersionFromRelease(
          String(release.name ?? ''),
          String(release.body ?? '')
        );
        if (!latestVersion) return;

        const matchingAsset = Array.isArray(release.assets)
          ? release.assets.find(
              (a) =>
                typeof a?.name === 'string' &&
                a.name.toLowerCase() === detected.assetName.toLowerCase() &&
                typeof a?.browser_download_url === 'string' &&
                a.browser_download_url.startsWith('https://')
            )
          : undefined;

        const downloadUrl =
          typeof matchingAsset?.browser_download_url === 'string'
            ? matchingAsset.browser_download_url
            : detected.fallbackUrl;

        try {
          const cachePayload: CachedCheck = {
            checkedAt: Date.now(),
            latestVersion,
            downloadUrl,
          };
          window.sessionStorage.setItem(cacheKey, JSON.stringify(cachePayload));
        } catch {
          // Ignore storage write error
        }

        applyResult(latestVersion, downloadUrl);
      })
      .catch(() => {
        // Silent failure when offline or rate-limited
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [apkDownloadUrl, exeDownloadUrl]);

  if (!updateInfo) return null;

  const handleDismiss = () => {
    try {
      window.sessionStorage.setItem(
        `${DISMISS_KEY_PREFIX}${updateInfo.platform}`,
        updateInfo.latestVersion
      );
    } catch {
      // Ignore storage error
    }
    setUpdateInfo(null);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-emerald-700 text-white border-b border-emerald-800 px-3 sm:px-4 py-2 text-xs sm:text-[13px]"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ArrowUpCircle className="w-4 h-4 text-emerald-200 shrink-0" />
          <p className="font-medium leading-snug">
            {t.updateBanner.availablePrefix} (
            {updateInfo.platform === 'android'
              ? t.updateBanner.androidApp
              : t.updateBanner.windowsApp}{' '}
            <strong>v{updateInfo.latestVersion}</strong>) —{' '}
            {t.updateBanner.currentVersion}{' '}
            <span className="font-mono text-emerald-100">
              v{updateInfo.currentVersion}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={updateInfo.downloadUrl}
            download={updateInfo.fileName}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-white text-emerald-900 hover:bg-emerald-50 font-bold text-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.updateBanner.updateBtn}</span>
          </a>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={t.updateBanner.dismissLabel}
            className="p-1 rounded hover:bg-emerald-600/70 text-emerald-100 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { ArrowUpCircle, Download, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  GITHUB_REPO,
  compareVersions,
  fetchLatestAppRelease,
  type AppReleasePlatform,
} from '../services/appReleaseService';

interface AppUpdateBannerProps {
  apkDownloadUrl?: string;
  exeDownloadUrl?: string;
}

type DetectedApp = {
  platform: AppReleasePlatform;
  version: string;
  assetName: string;
  fallbackUrl: string;
};

const DISMISS_KEY_PREFIX = 'unlocka2z_app_update_dismiss_v2_';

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
      assetName: 'Al-Amin-Hardware-Academy-v5.0.21.apk',
      fallbackUrl:
        apkDownloadUrl ||
        `https://github.com/${GITHUB_REPO}/releases/download/android-v5.0.21/Al-Amin-Hardware-Academy-v5.0.21.apk`,
    };
  }

  const desktopMatch = ua.match(
    /(?:AlAminAcademyDesktop|al-amin-hardware-academy-desktop)\/([0-9]+(?:\.[0-9]+){1,3})/i
  );
  if (desktopMatch?.[1]) {
    return {
      platform: 'windows',
      version: desktopMatch[1],
      assetName: 'Al-Amin-Hardware-Academy-Setup.exe',
      fallbackUrl:
        exeDownloadUrl ||
        `https://github.com/${GITHUB_REPO}/releases/download/windows-latest/Al-Amin-Hardware-Academy-Setup.exe`,
    };
  }

  return null;
}

export function AppUpdateBanner({
  apkDownloadUrl = '',
  exeDownloadUrl = '',
}: AppUpdateBannerProps) {
  const { t } = useLanguage();
  const [updateInfo, setUpdateInfo] = useState<{
    platform: AppReleasePlatform;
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
    const dismissKey = `${DISMISS_KEY_PREFIX}${detected.platform}`;

    void fetchLatestAppRelease(detected.platform).then((release) => {
      if (cancelled || !release) return;
      if (compareVersions(release.version, detected.version) <= 0) return;
      try {
        if (window.sessionStorage.getItem(dismissKey) === release.version) return;
      } catch {
        // Ignore storage error
      }
      setUpdateInfo({
        platform: detected.platform,
        currentVersion: detected.version,
        latestVersion: release.version,
        downloadUrl: release.downloadUrl || detected.fallbackUrl,
        fileName: release.fileName || detected.assetName,
      });
    });

    return () => {
      cancelled = true;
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

const { app, BrowserWindow, Menu, shell, session } = require('electron');
const fs = require('fs');
const path = require('path');

function loadConfig() {
  const fallback = {
    appUrl: 'https://ais-pre-gqsgtfg7s2nptk4kwjd2jg-986182791035.asia-northeast1.run.app',
    appTitle: 'Al Amin Hardware Academy',
  };
  try {
    const raw = fs.readFileSync(path.join(__dirname, 'academy-config.json'), 'utf8');
    const parsed = JSON.parse(raw);
    const candidate = String(process.env.ACADEMY_APP_URL || parsed.appUrl || '').trim();
    if (/^https:\/\//i.test(candidate)) {
      return {
        appUrl: candidate,
        appTitle: String(parsed.appTitle || fallback.appTitle),
      };
    }
  } catch {
    // Use fallback config
  }
  return fallback;
}

const config = loadConfig();
const APP_ORIGIN = new URL(config.appUrl).origin;

let mainWindow = null;

function isInternalOrAuthUrl(targetUrl) {
  try {
    const u = new URL(targetUrl);
    if (u.origin === APP_ORIGIN) return true;
    const host = u.hostname.toLowerCase();
    return (
      host === 'accounts.google.com' ||
      host.endsWith('.google.com') ||
      host.endsWith('.firebaseapp.com') ||
      host.endsWith('.web.app') ||
      host.endsWith('.run.app') ||
      host.endsWith('.pages.dev')
    );
  } catch {
    return false;
  }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderOfflinePage(win) {
  const safeTitle = escapeHtml(config.appTitle);
  const safeUrl = escapeHtml(config.appUrl);
  const html = `<!doctype html>
<html lang="bn">
  <head>
    <meta charset="UTF-8" />
    <title>${safeTitle} — Offline</title>
    <style>
      body {
        margin: 0;
        font-family: 'Segoe UI', system-ui, sans-serif;
        background: #0b1f4d;
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        padding: 24px;
      }
      .card {
        background: #ffffff;
        color: #0f172a;
        max-width: 440px;
        width: 100%;
        border-radius: 12px;
        padding: 28px;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
      }
      h1 { margin: 0 0 10px; font-size: 20px; color: #0b1f4d; }
      p { margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #334155; }
      button {
        background: #0b1f4d;
        color: #fff;
        border: 0;
        padding: 10px 18px;
        font-size: 14px;
        font-weight: 600;
        border-radius: 6px;
        cursor: pointer;
      }
      button:hover { background: #132f73; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>ইন্টারনেট সংযোগ পাওয়া যায়নি</h1>
      <p>Al Amin Hardware Academy চালু করতে ইন্টারনেট সংযোগ প্রয়োজন। ওয়াইফাই বা মোবাইল ডাটা চালু করে আবার চেষ্টা করুন।</p>
      <a href="${safeUrl}" style="display:inline-block;background:#0b1f4d;color:#fff;text-decoration:none;padding:10px 18px;font-size:14px;font-weight:600;border-radius:6px;">আবার চেষ্টা করুন</a>
    </div>
  </body>
</html>`;
  win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
}

function createWindow() {
  const icoPath = path.join(__dirname, 'build', 'icon.ico');
  const pngPath = path.join(__dirname, 'build', 'icon.png');
  const windowIcon =
    process.platform === 'win32' && fs.existsSync(icoPath)
      ? icoPath
      : fs.existsSync(pngPath)
      ? pngPath
      : undefined;
  const persistentSession = session.fromPartition('persist:alamin_academy');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: config.appTitle,
    backgroundColor: '#0B1F4D',
    icon: windowIcon,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      session: persistentSession,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const menuTemplate = [
    {
      label: 'Academy',
      submenu: [
        {
          label: 'Home',
          click: () => {
            if (mainWindow) mainWindow.loadURL(config.appUrl);
          },
        },
        {
          label: 'Reload',
          accelerator: 'CmdOrCtrl+R',
          click: () => {
            if (mainWindow) mainWindow.reload();
          },
        },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(menuTemplate));

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isInternalOrAuthUrl(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          parent: mainWindow,
          modal: false,
          width: 520,
          height: 680,
          autoHideMenuBar: true,
          webPreferences: {
            session: persistentSession,
            contextIsolation: true,
            nodeIntegration: false,
          },
        },
      };
    }
    void shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isInternalOrAuthUrl(url)) {
      event.preventDefault();
      void shell.openExternal(url);
    }
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, _desc, validatedURL) => {
    if (errorCode === -3) return;
    if (!validatedURL || validatedURL.startsWith(APP_ORIGIN)) {
      renderOfflinePage(mainWindow);
    }
  });

  mainWindow.loadURL(config.appUrl);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    app.setAppUserModelId('com.alaminhardwareacademy.desktop');
    createWindow();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}

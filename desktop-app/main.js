const { app, BrowserWindow, clipboard, desktopCapturer, ipcMain, Menu, screen, shell, session } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

function loadConfig() {
  const fallback = {
    appUrl: 'https://unlocka2z.pages.dev',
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
let remoteControlEnabled = false;
let inputWorker = null;
let isMiniWindow = false;
let savedWindowState = null;

// Windows-only persistent PowerShell Win32 input helper (zero external EXE dependencies)
const WIN_INPUT_PS_SCRIPT = `
Add-Type -AssemblyName System.Windows.Forms
$code = @"
using System;
using System.Runtime.InteropServices;
public static class WinInput {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int nIndex);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, int dx, int dy, int dwData, UIntPtr dwExtraInfo);
  public const uint LEFTDOWN = 0x0002;
  public const uint LEFTUP = 0x0004;
  public const uint RIGHTDOWN = 0x0008;
  public const uint RIGHTUP = 0x0010;
  public const uint MIDDLEDOWN = 0x0020;
  public const uint MIDDLEUP = 0x0040;
  public const uint WHEEL = 0x0800;
}
"@
Add-Type -TypeDefinition $code -Language CSharp
[WinInput]::SetProcessDPIAware() | Out-Null

function Get-ScreenXY($nx, $ny) {
  $w = [WinInput]::GetSystemMetrics(0)
  $h = [WinInput]::GetSystemMetrics(1)
  $x = [int][Math]::Round([Math]::Max(0.0, [Math]::Min(1.0, $nx)) * [Math]::Max(1, $w - 1))
  $y = [int][Math]::Round([Math]::Max(0.0, [Math]::Min(1.0, $ny)) * [Math]::Max(1, $h - 1))
  return @($x, $y)
}

while ($true) {
  $line = [Console]::In.ReadLine()
  if ($null -eq $line) { break }
  $parts = $line.Split(' ')
  if ($parts.Length -lt 1) { continue }
  $cmd = $parts[0]
  try {
    switch ($cmd) {
      'M' {
        if ($parts.Length -ge 3) {
          $pt = Get-ScreenXY ([double]$parts[1]) ([double]$parts[2])
          [WinInput]::SetCursorPos($pt[0], $pt[1]) | Out-Null
        }
      }
      'D' {
        if ($parts.Length -ge 4) {
          $pt = Get-ScreenXY ([double]$parts[2]) ([double]$parts[3])
          [WinInput]::SetCursorPos($pt[0], $pt[1]) | Out-Null
          $flag = switch ($parts[1]) {
            'R' { [WinInput]::RIGHTDOWN }
            'M' { [WinInput]::MIDDLEDOWN }
            default { [WinInput]::LEFTDOWN }
          }
          [WinInput]::mouse_event($flag, 0, 0, 0, [UIntPtr]::Zero)
        }
      }
      'U' {
        if ($parts.Length -ge 4) {
          $pt = Get-ScreenXY ([double]$parts[2]) ([double]$parts[3])
          [WinInput]::SetCursorPos($pt[0], $pt[1]) | Out-Null
          $flag = switch ($parts[1]) {
            'R' { [WinInput]::RIGHTUP }
            'M' { [WinInput]::MIDDLEUP }
            default { [WinInput]::LEFTUP }
          }
          [WinInput]::mouse_event($flag, 0, 0, 0, [UIntPtr]::Zero)
        }
      }
      'C' {
        if ($parts.Length -ge 4) {
          $pt = Get-ScreenXY ([double]$parts[2]) ([double]$parts[3])
          [WinInput]::SetCursorPos($pt[0], $pt[1]) | Out-Null
          if ($parts[1] -eq 'R') {
            [WinInput]::mouse_event([WinInput]::RIGHTDOWN, 0, 0, 0, [UIntPtr]::Zero)
            [WinInput]::mouse_event([WinInput]::RIGHTUP, 0, 0, 0, [UIntPtr]::Zero)
          } elseif ($parts[1] -eq 'M') {
            [WinInput]::mouse_event([WinInput]::MIDDLEDOWN, 0, 0, 0, [UIntPtr]::Zero)
            [WinInput]::mouse_event([WinInput]::MIDDLEUP, 0, 0, 0, [UIntPtr]::Zero)
          } else {
            [WinInput]::mouse_event([WinInput]::LEFTDOWN, 0, 0, 0, [UIntPtr]::Zero)
            [WinInput]::mouse_event([WinInput]::LEFTUP, 0, 0, 0, [UIntPtr]::Zero)
          }
        }
      }
      'DC' {
        if ($parts.Length -ge 3) {
          $pt = Get-ScreenXY ([double]$parts[1]) ([double]$parts[2])
          [WinInput]::SetCursorPos($pt[0], $pt[1]) | Out-Null
          [WinInput]::mouse_event([WinInput]::LEFTDOWN, 0, 0, 0, [UIntPtr]::Zero)
          [WinInput]::mouse_event([WinInput]::LEFTUP, 0, 0, 0, [UIntPtr]::Zero)
          Start-Sleep -Milliseconds 40
          [WinInput]::mouse_event([WinInput]::LEFTDOWN, 0, 0, 0, [UIntPtr]::Zero)
          [WinInput]::mouse_event([WinInput]::LEFTUP, 0, 0, 0, [UIntPtr]::Zero)
        }
      }
      'W' {
        if ($parts.Length -ge 4) {
          $pt = Get-ScreenXY ([double]$parts[1]) ([double]$parts[2])
          [WinInput]::SetCursorPos($pt[0], $pt[1]) | Out-Null
          $delta = [int]$parts[3]
          [WinInput]::mouse_event([WinInput]::WHEEL, 0, 0, $delta, [UIntPtr]::Zero)
        }
      }
      'K' {
        if ($parts.Length -ge 2) {
          $bytes = [Convert]::FromBase64String($parts[1])
          $seq = [System.Text.Encoding]::UTF8.GetString($bytes)
          [System.Windows.Forms.SendKeys]::SendWait($seq)
        }
      }
    }
  } catch {
    # Ignore transient input errors
  }
}
`;

function startInputWorker() {
  if (process.platform !== 'win32') return null;
  if (inputWorker && !inputWorker.killed) return inputWorker;
  try {
    const encoded = Buffer.from(WIN_INPUT_PS_SCRIPT, 'utf16le').toString('base64');
    inputWorker = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
      {
        windowsHide: true,
        stdio: ['pipe', 'ignore', 'ignore'],
      }
    );
    inputWorker.on('exit', () => {
      inputWorker = null;
    });
    inputWorker.on('error', () => {
      inputWorker = null;
    });
    return inputWorker;
  } catch {
    inputWorker = null;
    return null;
  }
}

function stopInputWorker() {
  if (inputWorker) {
    try {
      inputWorker.stdin.end();
      inputWorker.kill();
    } catch {
      // Ignore worker kill errors
    }
    inputWorker = null;
  }
}

function writeWorkerLine(line) {
  if (!remoteControlEnabled || process.platform !== 'win32') return false;
  const worker = startInputWorker();
  if (!worker || !worker.stdin || worker.stdin.destroyed) return false;
  try {
    worker.stdin.write(`${line}\n`);
    return true;
  } catch {
    return false;
  }
}

function isTrustedSender(event) {
  try {
    const senderUrl = event.senderFrame ? event.senderFrame.url : '';
    if (!senderUrl) return false;
    return new URL(senderUrl).origin === APP_ORIGIN;
  } catch {
    return false;
  }
}

function clampNorm(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(1, n)).toFixed(5);
}

function mapButton(btn) {
  if (btn === 'right') return 'R';
  if (btn === 'middle') return 'M';
  return 'L';
}

function escapeSendKeysChar(ch) {
  if ('+^%~(){}[]'.includes(ch)) return `{${ch}}`;
  return ch;
}

function toSendKeysSequence(payload) {
  const key = String(payload.key || '');
  if (!key) return '';

  const specialMap = {
    Enter: '{ENTER}',
    Backspace: '{BACKSPACE}',
    Tab: '{TAB}',
    Escape: '{ESC}',
    Delete: '{DELETE}',
    Insert: '{INSERT}',
    Home: '{HOME}',
    End: '{END}',
    PageUp: '{PGUP}',
    PageDown: '{PGDN}',
    ArrowUp: '{UP}',
    ArrowDown: '{DOWN}',
    ArrowLeft: '{LEFT}',
    ArrowRight: '{RIGHT}',
    ' ': ' ',
    F1: '{F1}',
    F2: '{F2}',
    F3: '{F3}',
    F4: '{F4}',
    F5: '{F5}',
    F6: '{F6}',
    F7: '{F7}',
    F8: '{F8}',
    F9: '{F9}',
    F10: '{F10}',
    F11: '{F11}',
    F12: '{F12}',
  };

  let token = '';
  if (Object.prototype.hasOwnProperty.call(specialMap, key)) {
    token = specialMap[key];
  } else if (key.length === 1) {
    token = escapeSendKeysChar(payload.ctrl || payload.alt ? key.toLowerCase() : key);
  } else {
    return '';
  }

  let prefix = '';
  if (payload.ctrl) prefix += '^';
  if (payload.alt) prefix += '%';
  if (payload.shift && key.length !== 1) prefix += '+';
  return `${prefix}${token}`;
}

function registerRemoteDeskIpc() {
  ipcMain.handle('desk:set-control-enabled', (event, enabled) => {
    if (!isTrustedSender(event)) return { ok: false, reason: 'untrusted' };
    if (process.platform !== 'win32') return { ok: false, reason: 'unsupported_os' };
    remoteControlEnabled = Boolean(enabled);
    if (remoteControlEnabled) {
      startInputWorker();
    } else {
      stopInputWorker();
    }
    return { ok: true, enabled: remoteControlEnabled };
  });

  ipcMain.handle('desk:remote-input', (event, payload) => {
    if (!isTrustedSender(event) || !remoteControlEnabled || process.platform !== 'win32') {
      return false;
    }
    if (!payload || typeof payload !== 'object') return false;

    if (payload.t === 'mouse') {
      const nx = clampNorm(payload.x);
      const ny = clampNorm(payload.y);
      if (nx === null || ny === null) return false;
      const btn = mapButton(payload.button);
      switch (payload.action) {
        case 'move':
          return writeWorkerLine(`M ${nx} ${ny}`);
        case 'down':
          return writeWorkerLine(`D ${btn} ${nx} ${ny}`);
        case 'up':
          return writeWorkerLine(`U ${btn} ${nx} ${ny}`);
        case 'click':
          return writeWorkerLine(`C ${btn} ${nx} ${ny}`);
        case 'dblclick':
          return writeWorkerLine(`DC ${nx} ${ny}`);
        case 'wheel': {
          const rawDy = Number(payload.dy);
          if (!Number.isFinite(rawDy)) return false;
          const delta = Math.max(-1200, Math.min(1200, Math.round(-rawDy)));
          return writeWorkerLine(`W ${nx} ${ny} ${delta}`);
        }
        default:
          return false;
      }
    }

    if (payload.t === 'key') {
      const seq = toSendKeysSequence(payload);
      if (!seq) return false;
      const encoded = Buffer.from(seq, 'utf8').toString('base64');
      return writeWorkerLine(`K ${encoded}`);
    }

    return false;
  });

  ipcMain.handle('desk:set-mini-window', (event, enabled) => {
    if (!isTrustedSender(event) || !mainWindow || mainWindow.isDestroyed()) {
      return { ok: false, enabled: isMiniWindow };
    }
    const wantMini = Boolean(enabled);
    if (wantMini === isMiniWindow) {
      return { ok: true, enabled: isMiniWindow };
    }

    if (wantMini) {
      if (mainWindow.isFullScreen()) {
        mainWindow.setFullScreen(false);
      }
      const wasMaximized = mainWindow.isMaximized();
      savedWindowState = {
        bounds: mainWindow.getNormalBounds ? mainWindow.getNormalBounds() : mainWindow.getBounds(),
        wasMaximized,
      };
      if (wasMaximized) {
        mainWindow.unmaximize();
      }
      const workArea = screen.getDisplayMatching(mainWindow.getBounds()).workArea;
      const miniW = Math.min(440, workArea.width - 24);
      const miniH = Math.min(300, workArea.height - 24);
      const miniX = workArea.x + workArea.width - miniW - 16;
      const miniY = workArea.y + workArea.height - miniH - 16;

      mainWindow.setMinimumSize(320, 220);
      mainWindow.setBounds({ x: miniX, y: miniY, width: miniW, height: miniH });
      mainWindow.setAlwaysOnTop(true, 'floating');
      isMiniWindow = true;
    } else {
      mainWindow.setAlwaysOnTop(false);
      mainWindow.setMinimumSize(960, 640);
      if (savedWindowState?.bounds) {
        mainWindow.setBounds(savedWindowState.bounds);
      } else {
        mainWindow.setSize(1280, 820);
      }
      if (savedWindowState?.wasMaximized) {
        mainWindow.maximize();
      }
      savedWindowState = null;
      isMiniWindow = false;
    }

    return { ok: true, enabled: isMiniWindow };
  });

  ipcMain.handle('desk:focus-window', (event) => {
    if (!isTrustedSender(event) || !mainWindow || mainWindow.isDestroyed()) {
      return false;
    }
    try {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
      if (typeof mainWindow.flashFrame === 'function') {
        mainWindow.flashFrame(true);
      }
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle('desk:minimize-window', (event) => {
    if (!isTrustedSender(event) || !mainWindow || mainWindow.isDestroyed()) {
      return false;
    }
    try {
      if (isMiniWindow) {
        mainWindow.setAlwaysOnTop(false);
        isMiniWindow = false;
      }
      if (mainWindow.isFullScreen()) {
        mainWindow.setFullScreen(false);
      }
      if (!mainWindow.isMinimized()) {
        mainWindow.minimize();
      }
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle('desk:read-clipboard', (event) => {
    if (!isTrustedSender(event)) return { ok: false, text: '' };
    try {
      const text = String(clipboard.readText() || '').slice(0, 8000);
      return { ok: true, text };
    } catch {
      return { ok: false, text: '' };
    }
  });

  ipcMain.handle('desk:write-clipboard', (event, text) => {
    if (!isTrustedSender(event)) return false;
    try {
      clipboard.writeText(String(text ?? '').slice(0, 8000));
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle('desk:open-hishabdesk', (event) => {
    if (!isTrustedSender(event) || !mainWindow || mainWindow.isDestroyed()) return false;
    try {
      void mainWindow.loadURL(EMBEDDED_PRIVATE_URL);
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle('desk:open-academy-home', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    try {
      void mainWindow.loadURL(config.appUrl);
      return true;
    } catch {
      return false;
    }
  });
}

const EMBEDDED_PRIVATE_HOST = 'alaminsarkar-bsc.github.io';
const EMBEDDED_PRIVATE_URL = 'https://alaminsarkar-bsc.github.io/AB-Combo/';

function buildCleanChromeUserAgent(ua) {
  return String(ua || '')
    .replace(/\s+Electron\/\S+/gi, '')
    .replace(/\s+al-amin-hardware-academy-desktop\/\S+/gi, '')
    .trim();
}

function isEmbeddedPrivateUrl(targetUrl) {
  try {
    return new URL(targetUrl).hostname.toLowerCase() === EMBEDDED_PRIVATE_HOST;
  } catch {
    return false;
  }
}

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
      host.endsWith('.pages.dev') ||
      host === EMBEDDED_PRIVATE_HOST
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

  // Enable seamless getDisplayMedia() inside Electron for the built-in Remote Desk
  if (typeof persistentSession.setDisplayMediaRequestHandler === 'function') {
    persistentSession.setDisplayMediaRequestHandler(async (_request, callback) => {
      try {
        const sources = await desktopCapturer.getSources({ types: ['screen'] });
        if (sources && sources.length > 0) {
          callback({ video: sources[0] });
          return;
        }
        callback({});
      } catch {
        callback({});
      }
    });
  }

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: config.appTitle,
    backgroundColor: '#0B1F4D',
    icon: windowIcon,
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      session: persistentSession,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: false,
      backgroundThrottling: false,
    },
  });

  const cleanUa = buildCleanChromeUserAgent(mainWindow.webContents.getUserAgent());
  mainWindow.webContents.setUserAgent(cleanUa);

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
          label: 'Remote Desk',
          click: () => {
            if (mainWindow) mainWindow.loadURL(`${config.appUrl}?view=desk`);
          },
        },
        {
          label: 'HishabDesk ERP',
          click: () => {
            if (mainWindow) void mainWindow.loadURL(EMBEDDED_PRIVATE_URL);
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

  mainWindow.webContents.on('before-input-event', (event, input) => {
    const key = String(input.key || '').toLowerCase();
    if (
      key === 'f12' ||
      ((input.control || input.meta) && input.shift && (key === 'i' || key === 'j' || key === 'c')) ||
      ((input.control || input.meta) && key === 'u')
    ) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.on('context-menu', (event, params) => {
    const pageUrl = mainWindow ? mainWindow.webContents.getURL() : '';
    if (
      isEmbeddedPrivateUrl(pageUrl) ||
      (params && params.frameURL && isEmbeddedPrivateUrl(params.frameURL))
    ) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.on('did-create-window', (childWin) => {
    try {
      childWin.webContents.setUserAgent(cleanUa);
      childWin.setMenuBarVisibility(false);
      childWin.webContents.on('before-input-event', (event, input) => {
        const key = String(input.key || '').toLowerCase();
        if (
          key === 'f12' ||
          ((input.control || input.meta) && input.shift && (key === 'i' || key === 'j' || key === 'c')) ||
          ((input.control || input.meta) && key === 'u')
        ) {
          event.preventDefault();
        }
      });
    } catch {
      // Ignore child window styling errors
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isEmbeddedPrivateUrl(url)) {
      return { action: 'deny' };
    }
    if (isInternalOrAuthUrl(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          parent: mainWindow,
          modal: false,
          width: 520,
          height: 680,
          title: 'Sign In',
          autoHideMenuBar: true,
          webPreferences: {
            session: persistentSession,
            contextIsolation: true,
            nodeIntegration: false,
            devTools: false,
          },
        },
      };
    }
    void shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (isEmbeddedPrivateUrl(url)) {
      // Keep strictly inside the app window; never open externally
      return;
    }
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
    remoteControlEnabled = false;
    stopInputWorker();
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
    registerRemoteDeskIpc();
    createWindow();
  });

  app.on('before-quit', () => {
    remoteControlEnabled = false;
    stopInputWorker();
  });

  app.on('window-all-closed', () => {
    remoteControlEnabled = false;
    stopInputWorker();
    if (process.platform !== 'darwin') app.quit();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}

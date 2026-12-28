const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('alAminDesktop', {
  isDesktopExe: true,
  platform: process.platform,
  supportsRemoteControl: process.platform === 'win32',
  supportsMiniWindow: true,
  setRemoteControlEnabled: (enabled) =>
    ipcRenderer.invoke('desk:set-control-enabled', Boolean(enabled)),
  setMiniWindowMode: (enabled) =>
    ipcRenderer.invoke('desk:set-mini-window', Boolean(enabled)),
  sendRemoteInput: (payload) => ipcRenderer.invoke('desk:remote-input', payload),
  focusWindow: () => ipcRenderer.invoke('desk:focus-window'),
  minimizeWindow: () => ipcRenderer.invoke('desk:minimize-window'),
  readClipboard: () => ipcRenderer.invoke('desk:read-clipboard'),
  writeClipboard: (text) => ipcRenderer.invoke('desk:write-clipboard', String(text ?? '')),
  openHishabDesk: () => ipcRenderer.invoke('desk:open-hishabdesk'),
  openAcademyHome: () => ipcRenderer.invoke('desk:open-academy-home'),
});

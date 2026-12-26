const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('alAminDesktop', {
  isDesktopExe: true,
  platform: process.platform,
  supportsRemoteControl: process.platform === 'win32',
  setRemoteControlEnabled: (enabled) =>
    ipcRenderer.invoke('desk:set-control-enabled', Boolean(enabled)),
  sendRemoteInput: (payload) => ipcRenderer.invoke('desk:remote-input', payload),
});

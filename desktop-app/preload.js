const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('alAminDesktop', {
  isDesktopExe: true,
  platform: process.platform,
});

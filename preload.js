const { contextBridge } = require('electron');

// Deliberately expose no Node.js APIs to the game page.
contextBridge.exposeInMainWorld('javaCraftDesktop', {
  isDesktopApp: true
});

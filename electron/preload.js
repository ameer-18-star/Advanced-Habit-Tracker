const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  // Notifications
  showNotification: (title, body) =>
    ipcRenderer.send('show-notification', { title, body }),

  // Backup
  saveBackup: (data) => ipcRenderer.invoke('save-backup', data),
  loadBackup: () => ipcRenderer.invoke('load-backup'),

  // Platform info
  platform: process.platform,
})
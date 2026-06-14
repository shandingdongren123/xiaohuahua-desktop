const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getSettings: () => ipcRenderer.invoke('get-settings'),
  getAssetForAction: (action) => ipcRenderer.invoke('get-asset-for-action', action),
  getRandomAsset: () => ipcRenderer.invoke('get-random-asset'),
  setPetSize: (size) => ipcRenderer.invoke('set-pet-size', size),
  setFollowMouse: (enabled) => ipcRenderer.invoke('set-follow-mouse', enabled),
  saveChatMessages: (messages) => ipcRenderer.invoke('save-chat-messages', messages),
  getChatMessages: () => ipcRenderer.invoke('get-chat-messages'),
  uploadAsset: (action) => ipcRenderer.invoke('upload-asset', action),
  deleteAsset: (action) => ipcRenderer.invoke('delete-asset', action),
  openPanel: () => ipcRenderer.send('open-panel'),
  quitApp: () => ipcRenderer.send('quit-app'),
  notifyRandomAsset: () => ipcRenderer.send('notify-random-asset'),
  onLoadAsset: (callback) => {
    ipcRenderer.on('load-asset', (_, data) => callback(data));
  },
  onPetSizeChanged: (callback) => {
    ipcRenderer.on('pet-size-changed', (_, size) => callback(size));
  },
  onAssetUpdated: (callback) => {
    ipcRenderer.on('asset-updated', (_, data) => callback(data));
  },
  onChatMessagesUpdated: (callback) => {
    ipcRenderer.on('chat-messages-updated', (_, messages) => callback(messages));
  }
});

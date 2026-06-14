const {
  app,
  BrowserWindow,
  ipcMain,
  screen,
  dialog,
  nativeImage
} = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const Store = require('electron-store');

const isMac = process.platform === 'darwin';
const isWin = process.platform === 'win32';

const ACTIONS = ['eat', 'sleep', 'play', 'sport', 'hello'];
const ACTION_LABELS = {
  eat: '吃饭饭',
  sleep: '睡觉觉',
  play: '玩一会',
  sport: '运动下',
  hello: '打招呼'
};

const DEFAULT_CHAT_MESSAGES = [
  '你好呀，我是花花',
  '今天的小苹果真美味',
  '天气真好，晒一晒眼睛',
  '今天是个好日子，我就简单讲几句'
];

const store = new Store({
  defaults: {
    assets: {
      eat: null,
      sleep: null,
      play: null,
      sport: null,
      hello: null
    },
    chatMessages: DEFAULT_CHAT_MESSAGES,
    petSize: 150,
    windowPosition: null
  }
});

let petWindow = null;
let panelWindow = null;

function getUserAssetsDir() {
  const dir = path.join(app.getPath('userData'), 'assets');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function getBuiltinAssetPath(action) {
  return path.join(__dirname, 'assets', 'builtin', `${action}.gif`);
}

function getAssetPath(action) {
  const custom = store.get(`assets.${action}`);
  if (custom && fs.existsSync(custom)) {
    return custom;
  }
  return getBuiltinAssetPath(action);
}

function getAssetType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.gif') return 'gif';
  if (ext === '.mp4') return 'mp4';
  if (ext === '.webm') return 'webm';
  return 'gif';
}

function toFileUrl(filePath) {
  return pathToFileURL(filePath).href;
}

function getRandomAction() {
  return ACTIONS[Math.floor(Math.random() * ACTIONS.length)];
}

function createPetWindow() {
  const savedPos = store.get('windowPosition');
  const petSize = store.get('petSize');
  const display = screen.getPrimaryDisplay();
  const defaultX = savedPos?.x ?? Math.round(display.workArea.width / 2 - petSize / 2);
  const defaultY = savedPos?.y ?? Math.round(display.workArea.height / 2 - petSize / 2);

  const windowOptions = {
    width: petSize + 40,
    height: petSize + 120,
    x: defaultX,
    y: defaultY,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  };

  if (isMac) {
    windowOptions.type = 'panel';
    windowOptions.vibrancy = 'under-window';
    windowOptions.visualEffectState = 'active';
  }

  if (isWin) {
    windowOptions.skipTaskbar = true;
  }

  petWindow = new BrowserWindow(windowOptions);

  petWindow.setIgnoreMouseEvents(false);
  petWindow.loadFile('pet.html');

  petWindow.once('ready-to-show', () => {
    petWindow.show();
    const randomAction = getRandomAction();
    petWindow.webContents.send('load-asset', {
      action: randomAction,
      src: toFileUrl(getAssetPath(randomAction)),
      type: getAssetType(getAssetPath(randomAction)),
      petSize: store.get('petSize')
    });
  });

  petWindow.on('moved', () => {
    if (petWindow && !petWindow.isDestroyed()) {
      const [x, y] = petWindow.getPosition();
      store.set('windowPosition', { x, y });
    }
  });

  petWindow.on('closed', () => {
    petWindow = null;
  });
}

function createPanelWindow() {
  if (panelWindow && !panelWindow.isDestroyed()) {
    if (panelWindow.isMinimized()) panelWindow.restore();
    panelWindow.show();
    panelWindow.focus();
    return;
  }

  panelWindow = new BrowserWindow({
    width: 520,
    height: 620,
    minWidth: 420,
    minHeight: 500,
    title: '花花控制面板',
    frame: true,
    resizable: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  panelWindow.loadFile('panel.html');

  panelWindow.once('ready-to-show', () => {
    panelWindow.show();
    panelWindow.focus();
  });

  panelWindow.on('close', (e) => {
    e.preventDefault();
    panelWindow.hide();
  });

  panelWindow.on('closed', () => {
    panelWindow = null;
  });
}

function registerIpcHandlers() {
  ipcMain.handle('get-settings', () => ({
    petSize: store.get('petSize'),
    chatMessages: store.get('chatMessages'),
    assets: ACTIONS.reduce((acc, action) => {
      const custom = store.get(`assets.${action}`);
      acc[action] = {
        label: ACTION_LABELS[action],
        custom: custom && fs.existsSync(custom) ? custom : null,
        builtin: getBuiltinAssetPath(action),
        current: getAssetPath(action),
        type: getAssetType(getAssetPath(action))
      };
      return acc;
    }, {})
  }));

  ipcMain.handle('get-asset-for-action', (_, action) => {
    const filePath = getAssetPath(action);
    return {
      action,
      src: toFileUrl(filePath),
      type: getAssetType(filePath),
      isCustom: !!store.get(`assets.${action}`)
    };
  });

  ipcMain.handle('get-random-asset', () => {
    const action = getRandomAction();
    const filePath = getAssetPath(action);
    return {
      action,
      src: toFileUrl(filePath),
      type: getAssetType(filePath)
    };
  });

  ipcMain.handle('set-pet-size', (_, size) => {
    const petSize = Math.max(80, Math.min(300, Number(size) || 150));
    store.set('petSize', petSize);
    if (petWindow && !petWindow.isDestroyed()) {
      petWindow.setSize(petSize + 40, petSize + 120);
      petWindow.webContents.send('pet-size-changed', petSize);
    }
    return petSize;
  });

  ipcMain.handle('save-chat-messages', (_, messages) => {
    const cleaned = (messages || [])
      .map((m) => String(m).trim())
      .filter((m) => m.length > 0);
    if (cleaned.length === 0) {
      store.set('chatMessages', DEFAULT_CHAT_MESSAGES);
      if (petWindow && !petWindow.isDestroyed()) {
        petWindow.webContents.send('chat-messages-updated', DEFAULT_CHAT_MESSAGES);
      }
      return DEFAULT_CHAT_MESSAGES;
    }
    store.set('chatMessages', cleaned);
    if (petWindow && !petWindow.isDestroyed()) {
      petWindow.webContents.send('chat-messages-updated', cleaned);
    }
    return cleaned;
  });

  ipcMain.handle('get-chat-messages', () => store.get('chatMessages'));

  ipcMain.handle('upload-asset', async (_, action) => {
    if (!ACTIONS.includes(action)) {
      throw new Error('无效的动作类型');
    }

    const result = await dialog.showOpenDialog(panelWindow || petWindow, {
      title: `上传 ${ACTION_LABELS[action]} 素材`,
      filters: [
        { name: '媒体文件', extensions: ['gif', 'mp4', 'webm'] }
      ],
      properties: ['openFile']
    });

    if (result.canceled || !result.filePaths.length) {
      return null;
    }

    const sourcePath = result.filePaths[0];
    const ext = path.extname(sourcePath).toLowerCase();
    if (!['.gif', '.mp4', '.webm'].includes(ext)) {
      throw new Error('仅支持 GIF、MP4、WebM 格式');
    }

    const destPath = path.join(getUserAssetsDir(), `${action}${ext}`);
    fs.copyFileSync(sourcePath, destPath);
    store.set(`assets.${action}`, destPath);

    const assetInfo = {
      action,
      src: toFileUrl(destPath),
      type: getAssetType(destPath),
      isCustom: true
    };

    if (petWindow && !petWindow.isDestroyed()) {
      petWindow.webContents.send('asset-updated', assetInfo);
    }

    return assetInfo;
  });

  ipcMain.handle('delete-asset', (_, action) => {
    if (!ACTIONS.includes(action)) {
      throw new Error('无效的动作类型');
    }

    const custom = store.get(`assets.${action}`);
    if (custom && fs.existsSync(custom)) {
      fs.unlinkSync(custom);
    }
    store.set(`assets.${action}`, null);

    const filePath = getBuiltinAssetPath(action);
    const assetInfo = {
      action,
      src: toFileUrl(filePath),
      type: 'gif',
      isCustom: false
    };

    if (petWindow && !petWindow.isDestroyed()) {
      petWindow.webContents.send('asset-updated', assetInfo);
    }

    return assetInfo;
  });

  ipcMain.on('open-panel', () => {
    createPanelWindow();
  });

  ipcMain.on('quit-app', () => {
    app.quit();
  });

  ipcMain.on('notify-random-asset', () => {
    if (petWindow && !petWindow.isDestroyed()) {
      const action = getRandomAction();
      const filePath = getAssetPath(action);
      petWindow.webContents.send('load-asset', {
        action,
        src: toFileUrl(filePath),
        type: getAssetType(filePath)
      });
    }
  });
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createPetWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createPetWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (!isMac) {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (panelWindow && !panelWindow.isDestroyed()) {
    panelWindow.removeAllListeners('close');
    panelWindow.close();
  }
});
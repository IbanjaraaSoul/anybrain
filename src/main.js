const { app, BrowserWindow, ipcMain, Menu, dialog } = require('electron');
const path = require('path');
const Store = require('electron-store');
const { AIProviderManager } = require('./ai/providers');
const { VSCodeIntegration } = require('./vscode/integration');

class AnyBrainApp {
  constructor() {
    this.mainWindow = null;
    this.store = new Store();
    this.aiProviderManager = new AIProviderManager(this.store);
    this.vscodeIntegration = new VSCodeIntegration();
    
    this.setupApp();
  }

  setupApp() {
    app.whenReady().then(() => {
      this.createMainWindow();
      this.setupMenu();
      this.setupIPC();
      
      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
          this.createMainWindow();
        }
      });
    });

    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });
  }

  createMainWindow() {
    this.mainWindow = new BrowserWindow({
      width: 1400,
      height: 900,
      minWidth: 1200,
      minHeight: 800,
      webPreferences: {
        nodeIntegration: true,
        contextIsolation: false,
        enableRemoteModule: true
      },
      titleBarStyle: 'hiddenInset',
      show: false
    });

    this.mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

    this.mainWindow.once('ready-to-show', () => {
      this.mainWindow.show();
    });

    // Open DevTools in development
    if (process.argv.includes('--dev')) {
      this.mainWindow.webContents.openDevTools();
    }
  }

  setupMenu() {
    const template = [
      {
        label: 'File',
        submenu: [
          {
            label: 'New File',
            accelerator: 'CmdOrCtrl+N',
            click: () => {
              this.mainWindow.webContents.send('menu-new-file');
            }
          },
          {
            label: 'Open File',
            accelerator: 'CmdOrCtrl+O',
            click: () => {
              this.openFile();
            }
          },
          {
            label: 'Open Folder',
            accelerator: 'CmdOrCtrl+Shift+O',
            click: () => {
              this.openFolder();
            }
          },
          { type: 'separator' },
          {
            label: 'Settings',
            accelerator: 'CmdOrCtrl+,',
            click: () => {
              this.mainWindow.webContents.send('menu-settings');
            }
          }
        ]
      },
      {
        label: 'Edit',
        submenu: [
          { role: 'undo' },
          { role: 'redo' },
          { type: 'separator' },
          { role: 'cut' },
          { role: 'copy' },
          { role: 'paste' }
        ]
      },
      {
        label: 'View',
        submenu: [
          { role: 'reload' },
          { role: 'forceReload' },
          { role: 'toggleDevTools' },
          { type: 'separator' },
          { role: 'resetZoom' },
          { role: 'zoomIn' },
          { role: 'zoomOut' },
          { type: 'separator' },
          { role: 'togglefullscreen' }
        ]
      },
      {
        label: 'AI',
        submenu: [
          {
            label: 'Chat',
            accelerator: 'CmdOrCtrl+Shift+C',
            click: () => {
              this.mainWindow.webContents.send('menu-ai-chat');
            }
          },
          {
            label: 'Code Completion',
            accelerator: 'CmdOrCtrl+Space',
            click: () => {
              this.mainWindow.webContents.send('menu-ai-completion');
            }
          },
          {
            label: 'Explain Code',
            accelerator: 'CmdOrCtrl+Shift+E',
            click: () => {
              this.mainWindow.webContents.send('menu-ai-explain');
            }
          }
        ]
      },
      {
        label: 'Help',
        submenu: [
          {
            label: 'About AnyBrain',
            click: () => {
              dialog.showMessageBox(this.mainWindow, {
                type: 'info',
                title: 'About AnyBrain',
                message: 'AnyBrain VS Code',
                detail: 'A free VS Code wrapper with AI integration\nVersion 1.0.0'
              });
            }
          }
        ]
      }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
  }

  setupIPC() {
    // AI Provider Management
    ipcMain.handle('get-ai-providers', () => {
      return this.aiProviderManager.getAvailableProviders();
    });

    ipcMain.handle('set-api-key', (event, provider, apiKey) => {
      return this.aiProviderManager.setApiKey(provider, apiKey);
    });

    ipcMain.handle('get-api-key', (event, provider) => {
      return this.aiProviderManager.getApiKey(provider);
    });

    ipcMain.handle('test-connection', (event, provider) => {
      return this.aiProviderManager.testConnection(provider);
    });

    // AI Chat
    ipcMain.handle('send-chat-message', async (event, provider, message, context) => {
      return await this.aiProviderManager.sendChatMessage(provider, message, context);
    });

    // Code Completion
    ipcMain.handle('get-code-completion', async (event, provider, code, language, position) => {
      return await this.aiProviderManager.getCodeCompletion(provider, code, language, position);
    });

    // VS Code Integration
    ipcMain.handle('open-vscode', (event, path) => {
      return this.vscodeIntegration.openVSCode(path);
    });

    ipcMain.handle('get-vscode-installed', () => {
      return this.vscodeIntegration.isVSCodeInstalled();
    });
  }

  async openFile() {
    const result = await dialog.showOpenDialog(this.mainWindow, {
      properties: ['openFile'],
      filters: [
        { name: 'All Files', extensions: ['*'] },
        { name: 'Text Files', extensions: ['txt', 'md', 'json', 'js', 'ts', 'py', 'java', 'cpp', 'c', 'h'] }
      ]
    });

    if (!result.canceled) {
      this.mainWindow.webContents.send('file-opened', result.filePaths[0]);
    }
  }

  async openFolder() {
    const result = await dialog.showOpenDialog(this.mainWindow, {
      properties: ['openDirectory']
    });

    if (!result.canceled) {
      this.mainWindow.webContents.send('folder-opened', result.filePaths[0]);
    }
  }
}

// Initialize the application
new AnyBrainApp();

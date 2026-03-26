import { app, BrowserWindow, screen, ipcMain, globalShortcut } from 'electron';
import path from 'path';
import { initDatabase, archiveOverdueTasks, cleanupExpiredArchives, createBackup, syncCycleReminders } from './database';
import { createTray, destroyTray } from './tray';
import { registerIpcHandlers } from './ipc';

let mainWindow: BrowserWindow | null = null;

// Single instance lock
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function createWindow(): void {
  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;

  const winWidth = 400;
  const winHeight = 720;
  const x = Math.round((screenWidth - winWidth) / 2);
  const y = Math.round((screenHeight - winHeight) / 2);

  const iconPath = path.join(__dirname, '../../assets/icon.png');

  mainWindow = new BrowserWindow({
    width: winWidth,
    height: winHeight,
    x,
    y,
    icon: iconPath,
    transparent: true,
    frame: false,
    skipTaskbar: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    alwaysOnTop: false,
    focusable: true,
    show: false,
    hasShadow: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      backgroundThrottling: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    console.log('[App] Window shown');
  });

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('[App] Renderer finished loading');
  });

  // Stay-visible: after every user interaction, briefly set alwaysOnTop to
  // break Windows' show-desktop tracking. Longer hold (2s) gives more reliable results.
  let onTopTimer: ReturnType<typeof setTimeout> | null = null;
  function refreshStayVisible() {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
    if (onTopTimer) clearTimeout(onTopTimer);
    onTopTimer = setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.setAlwaysOnTop(false);
      }
    }, 2000);
  }

  // Catch keyboard/input events
  mainWindow.webContents.on('before-input-event', () => {
    refreshStayVisible();
  });

  // Catch mouse clicks (sent from preload mousedown listener)
  ipcMain.on('user-interaction', () => {
    refreshStayVisible();
  });

  // Load the renderer
  const isDev = !app.isPackaged;
  const rendererPath = path.join(__dirname, '../renderer/index.html');

  if (isDev && process.argv.includes('--dev-server')) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(rendererPath);
  }

  // Edit mode IPC: enable/disable resizing and dragging
  ipcMain.on('editMode:enter', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setResizable(true);
    }
  });
  ipcMain.on('editMode:exit', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setResizable(false);
    }
  });

  createTray(mainWindow, () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
      refreshStayVisible();
    }
  });
}

app.whenReady().then(async () => {
  try {
    await initDatabase();
    console.log('[App] Database initialized');

    // Auto-backup on startup
    try {
      const backupResult = createBackup();
      console.log('[App] Backup:', backupResult.created ? 'created' : 'already exists',
        `(${backupResult.backupCount} backups)`);
    } catch (err) {
      console.error('[App] Backup error:', err);
    }

    registerIpcHandlers();
    archiveOverdueTasks();
    cleanupExpiredArchives();

    // Sync cycle reminders on startup
    try {
      const cycleResult = syncCycleReminders();
      if (cycleResult.created > 0) {
        console.log(`[App] Cycle reminders: ${cycleResult.created} created`);
      }
    } catch (err) {
      console.error('[App] Cycle reminder sync error:', err);
    }

    createWindow();

    // Global hotkey: Ctrl+Shift+Space for quick-add
    globalShortcut.register('Ctrl+Shift+Space', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.show();
        mainWindow.focus();
        mainWindow.webContents.send('quick-add-task');
      }
    });

    setInterval(() => {
      archiveOverdueTasks();
      syncCycleReminders();
    }, 60 * 60 * 1000);
  } catch (err) {
    console.error('[App] Startup error:', err);
  }
});

app.on('window-all-closed', () => {});

app.on('before-quit', () => {
  globalShortcut.unregisterAll();
  destroyTray();
});

app.on('activate', () => {
  if (mainWindow) mainWindow.show();
});

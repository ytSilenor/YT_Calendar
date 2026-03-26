import { Tray, Menu, nativeImage, BrowserWindow } from 'electron';
import path from 'path';

let tray: Tray | null = null;

export function createTray(mainWindow: BrowserWindow, bringToFront: () => void): Tray {
  // Load tray icon from assets
  const iconPath = path.join(__dirname, '../../assets/icon-16.png');
  const icon = nativeImage.createFromPath(iconPath);

  tray = new Tray(icon);
  tray.setToolTip('Desktop Calendar');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show Calendar',
      click: bringToFront,
    },
    {
      label: 'Quick Add Task',
      click: () => {
        bringToFront();
        setTimeout(() => {
          mainWindow.webContents.send('quick-add-task');
        }, 200);
      },
    },
    {
      label: 'Settings',
      click: () => {
        bringToFront();
        setTimeout(() => {
          mainWindow.webContents.send('open-settings');
        }, 200);
      },
    },
    { type: 'separator' },
    {
      label: 'Hide',
      click: () => {
        mainWindow.hide();
      },
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        (global as any).__quitting = true;
        require('electron').app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('click', bringToFront);

  return tray;
}

export function destroyTray(): void {
  if (tray) {
    tray.destroy();
    tray = null;
  }
}

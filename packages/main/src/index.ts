import { app, BrowserWindow, dialog, ipcMain, session } from 'electron';
import { join, resolve } from 'node:path';
import { existsSync, mkdirSync } from 'node:fs';
import {
  AddonRepository,
  CatalogRepository,
  UserRepository,
  Database,
  Logger,
} from '@streamvault/core';
import { AddonRegistry } from './addon/AddonRegistry.js';
import { AddonLoader } from './addon/AddonLoader.js';
import { TorrentManager } from './media/TorrentManager.js';
import { StreamResolver } from './media/StreamResolver.js';
import { startServer } from './server/index.js';

const log = Logger.forModule('Main');
const API_PORT = 7780;

Logger.setLevel((process.env['STREAMVAULT_LOG_LEVEL'] as 'debug' | 'info') ?? 'info');

let mainWindow: BrowserWindow | null = null;

async function createWindow(): Promise<void> {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 600,
    backgroundColor: '#141414',
    titleBarStyle: 'hiddenInset',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
    },
  });

  // Strict CSP — renderer can only talk to localhost (Fastify), TMDB,
  // and load media from http/https/blob/data
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; " +
            "script-src 'self'; " +
            "style-src 'self' 'unsafe-inline'; " +
            `connect-src 'self' http://127.0.0.1:${API_PORT} https://api.themoviedb.org https://api.torbox.app; ` +
            "img-src 'self' data: https: blob:; " +
            "media-src 'self' http://127.0.0.1:* https: blob:",
        ],
      },
    });
  });

  if (process.env['NODE_ENV'] === 'development' && process.env['ELECTRON_RENDERER_URL']) {
    await mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL']);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    await mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }
}

async function bootstrap(): Promise<void> {
  // User data directory (per-OS, handled by Electron)
  const userDataDir = app.getPath('userData');
  if (!existsSync(userDataDir)) mkdirSync(userDataDir, { recursive: true });

  const dbPath = join(userDataDir, 'streamvault.db');
  const database = new Database(dbPath);
  log.info(`database ready at ${dbPath}`);

  const addonRepo = new AddonRepository(database);
  const catalogRepo = new CatalogRepository(database);
  const userRepo = new UserRepository(database);

  const torrentManager = new TorrentManager();
  await torrentManager.start();

  const addonRegistry = new AddonRegistry();
  const addonLoader = new AddonLoader(addonRepo, addonRegistry, (magnet) =>
    torrentManager.addMagnet(magnet),
  );
  const streamResolver = new StreamResolver(addonRegistry, torrentManager);

  // Auto-install bundled first-party add-ons from the /addons directory
  await installBundledAddons(addonLoader);
  await addonLoader.loadEnabledAddons();

  await startServer(
    {
      db: database,
      addonRepo,
      catalogRepo,
      userRepo,
      addonLoader,
      addonRegistry,
      streamResolver,
    },
    API_PORT,
  );

  // IPC: native file picker for manual add-on installation
  ipcMain.handle('open-addon-file-picker', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Select add-on directory',
      properties: ['openDirectory'],
    });
    if (result.canceled || !result.filePaths[0]) return null;
    return addonLoader.installFromDirectory(result.filePaths[0]);
  });

  // Graceful shutdown
  app.on('before-quit', async (e) => {
    e.preventDefault();
    await torrentManager.stop();
    database.close();
    app.exit(0);
  });
}

/**
 * On first run, scan the /addons directory shipped with the app and
 * install each sub-directory as an add-on. User decides whether to enable.
 */
async function installBundledAddons(loader: AddonLoader): Promise<void> {
  const addonsDir = resolve(__dirname, '../../addons');
  if (!existsSync(addonsDir)) return;
  const { readdir } = await import('node:fs/promises');
  const entries = await readdir(addonsDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const addonPath = join(addonsDir, entry.name);
    try {
      await loader.installFromDirectory(addonPath);
      log.info(`bundled add-on installed: ${entry.name}`);
    } catch (err) {
      log.warn(`skipped bundled add-on ${entry.name}: ${String(err)}`);
    }
  }
}

app.whenReady().then(async () => {
  await bootstrap();
  await createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

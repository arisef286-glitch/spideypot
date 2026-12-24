/*
 * SPIDEYPOT — electron/main.cjs
 * ------------------------------------------------------------------
 * This file turns the web game into a real desktop program.
 * Electron is a "browser inside a box": it opens our game in its own
 * window, with no address bar and no internet needed.
 *
 * The game files are served through a tiny private address,
 * "app://spideypot/". That keeps fonts and modules happy (browsers
 * block some file:// features) and lets us lock the window down.
 *
 * Security choices (important even for a game):
 *   - nodeIntegration: false  -> web page code cannot use Node.js
 *   - contextIsolation: true  -> the page lives in its own safe world
 *   - sandbox: true           -> the renderer is locked down
 *   - new windows / external links are blocked or sent to the browser
 */
'use strict';

const { app, BrowserWindow, Menu, shell, protocol } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');

const APP_NAME = 'SpideyPot';
const APP_SCHEME = 'app';
const APP_HOST = 'spideypot';

/* A small dictionary that tells the browser what kind of file each
 * extension is. Without it, CSS or fonts might be treated as plain text. */
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

/* Must be called BEFORE the app is ready: ask Chromium to treat
 * app:// like a normal, secure website address. */
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true
    }
  }
]);

app.setName(APP_NAME);

const gotSingleInstanceLock = app.requestSingleInstanceLock();
let mainWindow = null;

/* Read a file from the web/ folder and send it back as a response.
 * The path check stops a request from escaping the web/ folder. */
async function handleAppRequest(request) {
  const webRoot = path.resolve(__dirname, '..', 'web');

  try {
    const url = new URL(request.url);
    if (url.host !== APP_HOST) {
      return new Response('Not found', { status: 404 });
    }

    let relativePath = decodeURIComponent(url.pathname);
    if (relativePath === '' || relativePath === '/') {
      relativePath = '/index.html';
    }

    const filePath = path.resolve(webRoot, '.' + relativePath);
    const rootWithSeparator = webRoot.endsWith(path.sep) ? webRoot : webRoot + path.sep;
    if (filePath !== webRoot && !filePath.startsWith(rootWithSeparator)) {
      return new Response('Forbidden', { status: 403 });
    }

    const data = await fs.readFile(filePath);
    const mimeType = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    return new Response(data, {
      status: 200,
      headers: {
        'content-type': mimeType,
        'cache-control': 'no-cache'
      }
    });
  } catch (error) {
    return new Response('Not found', { status: 404 });
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 900,
    minHeight: 620,
    show: false,
    title: 'SpideyPot — Honeypot Defense Simulator',
    backgroundColor: '#070c20',
    autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'web', 'assets', 'icons', 'icon-512.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: !app.isPackaged
    }
  });

  mainWindow.once('ready-to-show', function () {
    mainWindow.show();
  });

  mainWindow.loadURL(APP_SCHEME + '://' + APP_HOST + '/index.html');

  // Never open random web pages inside the game window.
  mainWindow.webContents.setWindowOpenHandler(function (details) {
    if (/^https?:\/\//i.test(details.url)) {
      shell.openExternal(details.url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', function (event, url) {
    const allowedPrefix = APP_SCHEME + '://' + APP_HOST + '/';
    if (!url.startsWith(allowedPrefix)) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) {
        shell.openExternal(url);
      }
    }
  });

  mainWindow.on('closed', function () {
    mainWindow = null;
  });
}

if (!gotSingleInstanceLock) {
  // A second copy was opened. The first copy will get focus instead.
  app.quit();
} else {
  app.on('second-instance', function () {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(function () {
    // A game does not need a File / Edit / View menu bar.
    Menu.setApplicationMenu(null);
    protocol.handle(APP_SCHEME, handleAppRequest);
    createWindow();

    app.on('activate', function () {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });

  app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}

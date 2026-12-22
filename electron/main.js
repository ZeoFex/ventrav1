const { app, BrowserWindow, ipcMain, Menu, shell } = require("electron");
const path = require("path");
const fs = require("fs");

// ── Single-instance lock ───────────────────────────────────────────────
// Must run before anything else. A second launch focuses the existing
// window rather than opening a second one.
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
}

// ── App identity & startup switches ────────────────────────────────────
app.setAppUserModelId("com.ventrapos.desktop");
// POS workflows must not have timers slowed when minimised/backgrounded.
app.commandLine.appendSwitch("disable-background-timer-throttling");
app.commandLine.appendSwitch("disable-renderer-backgrounding");
app.commandLine.appendSwitch("disable-backgrounding-occluded-windows");

// ── Where the app comes from ───────────────────────────────────────────
// The desktop app is a window onto the live VentraPOS site, so every
// download always runs the newest version and the installer holds no
// server passwords or keys. Offline work is handled by the site itself
// (service worker + saved sales that sync later).
const isDev = !app.isPackaged;
const APP_URL = (
  process.env.VENTRA_DESKTOP_URL ||
  (isDev ? "http://localhost:3000" : "https://www.ventrapos.com")
).replace(/\/+$/, "");
const APP_ORIGIN = new URL(APP_URL).origin;

const ICON_PATH = path.join(__dirname, "build", process.platform === "win32" ? "icon.ico" : "icon.png");
/** First page after start: the Modules page, which explains how VentraPOS works. */
const START_PATH = "/";
const SPLASH_HTML = path.join(__dirname, "splash.html");
const OFFLINE_HTML = path.join(__dirname, "offline.html");

// ── Logging ────────────────────────────────────────────────────────────
let logStream = null;
function getLogStream() {
  if (logStream || isDev) return logStream;
  try {
    const logPath = path.join(app.getPath("userData"), "app-debug.log");
    logStream = fs.createWriteStream(logPath, { flags: "a" });
  } catch {
    logStream = null;
  }
  return logStream;
}

function debugLog(msg) {
  console.log(msg);
  const stream = getLogStream();
  if (stream) stream.write(msg + "\n");
}

// ── Splash window ──────────────────────────────────────────────────────
// Shown on every launch, straight away, and kept up until the VentraPOS page
// has actually loaded, so people never see a blank white window.
const SPLASH_MIN_MS = 1500; // long enough to register, short enough not to slow anyone
const SPLASH_MAX_MS = 25000; // never hold the window back longer than this
let splashWindow = null;
let splashShownAt = 0;
let splashStatus = "Connecting to VentraPOS…";

function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 380,
    height: 440,
    frame: false,
    // Solid brand colour, not transparent: transparent windows can paint as
    // a white box on some Windows PCs before the page draws.
    transparent: false,
    resizable: false,
    movable: true,
    alwaysOnTop: true,
    skipTaskbar: false,
    show: true,
    backgroundColor: "#003527",
    icon: ICON_PATH,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  splashWindow.removeMenu();
  splashWindow.loadFile(SPLASH_HTML).catch((err) => {
    debugLog(`[splash] loadFile failed: ${err.message}`);
  });

  splashShownAt = Date.now();

  splashWindow.webContents.once("did-finish-load", () => {
    setSplashStatus(`Version ${app.getVersion()}`, "__splashVersion");
    setSplashStatus(splashStatus);
  });

  splashWindow.on("closed", () => {
    splashWindow = null;
  });
}

function setSplashStatus(text, fn = "__splashStatus") {
  if (fn === "__splashStatus") splashStatus = text;
  if (!splashWindow || splashWindow.isDestroyed()) return;
  const safe = String(text).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  splashWindow.webContents
    .executeJavaScript(`window.${fn} && window.${fn}("${safe}");`, true)
    .catch(() => {
      /* splash may be closing — fine */
    });
}

function closeSplashWindow() {
  if (splashWindow && !splashWindow.isDestroyed()) {
    splashWindow.close();
  }
  splashWindow = null;
}

// ── Custom Menu ────────────────────────────────────────────────────────
function buildMenu() {
  const template = [
    {
      label: "VentraPOS",
      submenu: [
        {
          label: "About VentraPOS",
          click: () => {
            const { dialog } = require("electron");
            dialog.showMessageBox(mainWindow, {
              type: "info",
              title: "About VentraPOS",
              message: "VentraPOS",
              detail: `Version ${app.getVersion()}\n\nRun your store from one place.\nCloud POS for supermarkets, pharmacies, restaurants, and growing retailers.\n\nPublished by ZeoFex Technologies\n© ${new Date().getFullYear()} ZeoFex Technologies`,
              icon: ICON_PATH,
            });
          },
        },
        { type: "separator" },
        {
          label: "Settings",
          accelerator: "CmdOrCtrl+,",
          click: () => navigateTo("/dashboard/settings"),
        },
        { type: "separator" },
        { label: "Quit VentraPOS", accelerator: "CmdOrCtrl+Q", role: "quit" },
      ],
    },
    {
      label: "Navigate",
      submenu: [
        {
          label: "Navigator (all modules)",
          accelerator: "CmdOrCtrl+0",
          click: () => navigateTo("/"),
        },
        {
          label: "Online shop",
          click: () => navigateTo("/shop"),
        },
        {
          label: "Dashboard",
          accelerator: "CmdOrCtrl+1",
          click: () => navigateTo("/dashboard"),
        },
        {
          label: "Point of Sale",
          accelerator: "CmdOrCtrl+2",
          click: () => navigateTo("/dashboard/pos"),
        },
        {
          label: "Products",
          accelerator: "CmdOrCtrl+3",
          click: () => navigateTo("/dashboard/products"),
        },
        {
          label: "Sales",
          accelerator: "CmdOrCtrl+4",
          click: () => navigateTo("/dashboard/sales"),
        },
        {
          label: "Customers",
          accelerator: "CmdOrCtrl+5",
          click: () => navigateTo("/dashboard/customers"),
        },
        {
          label: "Staff",
          accelerator: "CmdOrCtrl+6",
          click: () => navigateTo("/dashboard/staff"),
        },
        { type: "separator" },
        {
          label: "Back",
          accelerator: "Alt+Left",
          click: () => mainWindow?.webContents.goBack(),
        },
        {
          label: "Forward",
          accelerator: "Alt+Right",
          click: () => mainWindow?.webContents.goForward(),
        },
      ],
    },
    {
      label: "Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" },
      ],
    },
    {
      label: "View",
      submenu: [
        {
          label: "Reload",
          accelerator: "CmdOrCtrl+R",
          click: () => mainWindow?.webContents.reload(),
        },
        { type: "separator" },
        {
          label: "Zoom In",
          accelerator: "CmdOrCtrl+=",
          role: "zoomIn",
        },
        {
          label: "Zoom Out",
          accelerator: "CmdOrCtrl+-",
          role: "zoomOut",
        },
        {
          label: "Reset Zoom",
          accelerator: "CmdOrCtrl+Shift+0",
          role: "resetZoom",
        },
        { type: "separator" },
        {
          label: "Toggle Full Screen",
          accelerator: "F11",
          click: () => mainWindow?.setFullScreen(!mainWindow.isFullScreen()),
        },
        { type: "separator" },
        {
          label: "Developer Tools",
          accelerator: "CmdOrCtrl+Shift+I",
          click: () => mainWindow?.webContents.toggleDevTools(),
          visible: isDev,
        },
      ],
    },
    {
      label: "Window",
      submenu: [
        { role: "minimize" },
        {
          label: "Maximize",
          click: () => {
            if (mainWindow?.isMaximized()) {
              mainWindow.unmaximize();
            } else {
              mainWindow?.maximize();
            }
          },
        },
        { role: "close" },
      ],
    },
    {
      label: "Help",
      submenu: [
        {
          label: "Video guides",
          accelerator: "F1",
          click: () => navigateTo("/guides"),
        },
        {
          label: "Help Centre",
          click: () => navigateTo("/help"),
        },
        {
          label: "Ask Zuri",
          click: () => navigateTo("/dashboard/support"),
        },
        { type: "separator" },
        {
          label: "VentraPOS Website",
          click: () => shell.openExternal("https://ventrapos.com"),
        },
        {
          label: "Contact Support",
          click: () => shell.openExternal("https://ventrapos.com/contact"),
        },
        {
          label: "Pricing & Plans",
          click: () => shell.openExternal("https://ventrapos.com/pricing"),
        },
        { type: "separator" },
        {
          label: "About VentraPOS",
          click: () => shell.openExternal("https://ventrapos.com/about"),
        },
      ],
    },
  ];

  return Menu.buildFromTemplate(template);
}

/** Navigate inside the Next.js app */
function navigateTo(route) {
  if (!mainWindow) return;
  const currentUrl = mainWindow.webContents.getURL();
  try {
    const base = isAppUrl(currentUrl) ? new URL(currentUrl).origin : APP_URL;
    mainWindow.webContents.loadURL(`${base}${route}`);
  } catch {
    // fallback
  }
}

// ── Main window ────────────────────────────────────────────────────────
let mainWindow = null;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: "VentraPOS",
    icon: ICON_PATH,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
    show: false,
    backgroundColor: "#003527",
  });

  Menu.setApplicationMenu(buildMenu());

  // Reveal only once the page has fully loaded (not on first paint, which is
  // a blank white page while the site downloads), after the splash has been
  // up for at least SPLASH_MIN_MS. The app window appears first and the
  // splash closes after it, so there is no gap.
  let revealed = false;
  const reveal = () => {
    if (revealed || !mainWindow) return;
    revealed = true;
    clearTimeout(fallback);
    const wait = Math.max(0, SPLASH_MIN_MS - (Date.now() - splashShownAt));
    setTimeout(() => {
      if (!mainWindow) return;
      mainWindow.show();
      mainWindow.focus();
      setTimeout(closeSplashWindow, 150);
    }, wait);
  };
  const fallback = setTimeout(reveal, SPLASH_MAX_MS);
  mainWindow.webContents.on("did-finish-load", reveal);
  mainWindow.webContents.on("did-start-loading", () => {
    if (!revealed) setSplashStatus("Loading your workspace…");
  });

  // Links to other sites open in the normal browser; VentraPOS pages stay here.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAppUrl(url)) return { action: "allow" };
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });

  // No internet and nothing saved yet: show a friendly offline page that
  // retries by itself, instead of a blank window.
  mainWindow.webContents.on("did-fail-load", (_e, code, desc, url, isMainFrame) => {
    if (!isMainFrame || code === -3 /* aborted by a redirect */) return;
    debugLog(`[load] failed ${code} ${desc} ${url}`);
    const target = isAppUrl(url) ? url : `${APP_URL}${START_PATH}`;
    // The offline page finishing its load reveals the window (did-finish-load).
    mainWindow?.loadFile(OFFLINE_HTML, { query: { to: target } }).catch(() => {});
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function isAppUrl(url) {
  try {
    return new URL(url).origin === APP_ORIGIN;
  } catch {
    return false;
  }
}

async function boot() {
  createSplashWindow();
  createMainWindow();
  debugLog(`[boot] v${app.getVersion()} -> ${APP_URL}`);
  // Open on the Modules page; shop tools there ask people to sign in.
  mainWindow.loadURL(`${APP_URL}${START_PATH}`).catch((err) => {
    // did-fail-load shows the offline page; just log here.
    debugLog(`[boot] loadURL: ${err.message}`);
  });
}

// ── IPC handlers (window controls) ─────────────────────────────────────
ipcMain.handle("window:minimize", () => mainWindow?.minimize());
ipcMain.handle("window:maximize", () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow?.maximize();
  }
});
ipcMain.handle("window:close", () => mainWindow?.close());

// ── App lifecycle ──────────────────────────────────────────────────────
app.on("second-instance", () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
});

app.whenReady().then(boot);

app.on("window-all-closed", () => {
  if (logStream) {
    logStream.end();
    logStream = null;
  }
  app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    boot();
  }
});

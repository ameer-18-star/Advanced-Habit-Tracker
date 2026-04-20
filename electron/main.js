const {
  app,
  BrowserWindow,
  ipcMain,
  Notification,
  shell,
  Menu,
  nativeTheme,
} = require('electron')
const path = require('path')
const fs   = require('fs')

const isDev = process.env.NODE_ENV !== 'production'

let mainWindow

// ── Window creation ───────────────────────────────────────

function createWindow() {
  mainWindow = new BrowserWindow({
    width:           1280,
    height:          800,
    minWidth:        900,
    minHeight:       600,
    title:           'Habit Tracker',
    backgroundColor: '#020617',
    show:            false,
    // Frameless option — comment out if you want native frame
    // frame: false,
    webPreferences: {
      preload:          path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration:  false,
      // Prevent remote content from loading
      webSecurity:      true,
    },
  })

  // Load app
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    // Open DevTools in development
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(
      path.join(__dirname, '../dist/index.html')
    )
  }

  // Show window when ready — prevents white flash
  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
    mainWindow.focus()
  })

  // Handle external links — open in browser not in app
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  // Prevent navigation away from the app
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const appUrl = isDev
      ? 'http://localhost:5173'
      : `file://${path.join(__dirname, '../dist/index.html')}`
    if (!url.startsWith(appUrl)) {
      event.preventDefault()
      shell.openExternal(url)
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// ── App menu ──────────────────────────────────────────────

function buildMenu() {
  const template = [
    {
      label: 'Habit Tracker',
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        ...(isDev
          ? [
              { type: 'separator' },
              { role: 'toggleDevTools' },
            ]
          : []),
      ],
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        { role: 'close' },
      ],
    },
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

// ── App lifecycle ─────────────────────────────────────────

app.whenReady().then(() => {
  buildMenu()
  createWindow()

  // macOS — re-create window when dock icon is clicked
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// Prevent multiple instances
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })
}

// ── IPC — Notifications ───────────────────────────────────

ipcMain.on('show-notification', (event, { title, body, silent }) => {
  if (Notification.isSupported()) {
    const n = new Notification({
      title,
      body,
      silent: silent || false,
      // Use app icon if available
      ...(
        !isDev && fs.existsSync(
          path.join(__dirname, '../public/icon.png')
        )
          ? { icon: path.join(__dirname, '../public/icon.png') }
          : {}
      ),
    })
    n.show()

    // Click notification to focus app
    n.on('click', () => {
      if (mainWindow) {
        mainWindow.show()
        mainWindow.focus()
      }
    })
  }
})

// ── IPC — Backup file dialogs ─────────────────────────────

ipcMain.handle('save-backup', async (event, data) => {
  const { dialog } = require('electron')
  try {
    const { filePath, canceled } = await dialog.showSaveDialog(
      mainWindow,
      {
        title:       'Save Backup',
        defaultPath: `habit-tracker-backup-${
          new Date().toISOString().split('T')[0]
        }.json`,
        filters: [
          { name: 'JSON Backup', extensions: ['json'] },
          { name: 'All Files',   extensions: ['*']    },
        ],
      }
    )

    if (canceled || !filePath) {
      return { success: false, reason: 'canceled' }
    }

    fs.writeFileSync(filePath, data, 'utf-8')
    return { success: true, path: filePath }
  } catch (err) {
    console.error('Save backup error:', err)
    return { success: false, reason: err.message }
  }
})

ipcMain.handle('load-backup', async () => {
  const { dialog } = require('electron')
  try {
    const { filePaths, canceled } = await dialog.showOpenDialog(
      mainWindow,
      {
        title:      'Load Backup',
        filters: [
          { name: 'JSON Backup', extensions: ['json'] },
          { name: 'All Files',   extensions: ['*']    },
        ],
        properties: ['openFile'],
      }
    )

    if (canceled || filePaths.length === 0) {
      return { success: false, reason: 'canceled' }
    }

    const data = fs.readFileSync(filePaths[0], 'utf-8')
    return { success: true, data }
  } catch (err) {
    console.error('Load backup error:', err)
    return { success: false, reason: err.message }
  }
})

// ── IPC — Auto backup to custom path ─────────────────────

ipcMain.handle('auto-backup', async (event, { data, folderPath }) => {
  try {
    const fileName = `habit-tracker-auto-${
      new Date().toISOString().split('T')[0]
    }.json`
    const fullPath = path.join(folderPath, fileName)
    fs.writeFileSync(fullPath, data, 'utf-8')
    return { success: true, path: fullPath }
  } catch (err) {
    console.error('Auto backup error:', err)
    return { success: false, reason: err.message }
  }
})

ipcMain.handle('select-backup-folder', async () => {
  const { dialog } = require('electron')
  try {
    const { filePaths, canceled } = await dialog.showOpenDialog(
      mainWindow,
      {
        title:      'Select Backup Folder',
        properties: ['openDirectory', 'createDirectory'],
      }
    )

    if (canceled || filePaths.length === 0) {
      return { success: false, reason: 'canceled' }
    }

    return { success: true, path: filePaths[0] }
  } catch (err) {
    return { success: false, reason: err.message }
  }
})

// ── IPC — Theme sync ──────────────────────────────────────

ipcMain.on('set-theme', (event, theme) => {
  nativeTheme.themeSource = theme === 'light' ? 'light' : 'dark'
})

// ── IPC — App info ────────────────────────────────────────

ipcMain.handle('get-app-version', () => {
  return app.getVersion()
})

ipcMain.handle('get-app-path', () => {
  return app.getPath('userData')
})
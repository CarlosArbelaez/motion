'use strict';
// Punto de entrada de la app de escritorio (Electron).
const path = require('path');
const { app, BrowserWindow, ipcMain, session, desktopCapturer, safeStorage, shell } = require('electron');
const { Settings } = require('./settings');
const { Copilot } = require('./copilot');

const DEMO = process.argv.includes('--demo');
let mainWin = null;
let avatarWin = null;
let settings = null;
let copilot = null;

function createMainWindow() {
  mainWin = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 900,
    minHeight: 640,
    title: 'Copiloto de Reuniones',
    backgroundColor: '#0f1115',
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWin.removeMenu();
  mainWin.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'), { query: { demo: DEMO ? '1' : '0' } });
  mainWin.on('closed', () => { mainWin = null; app.quit(); });
}

function openAvatarWindow() {
  if (avatarWin) { avatarWin.focus(); return; }
  avatarWin = new BrowserWindow({
    width: 640,
    height: 640,
    title: 'Avatar - Copiloto', // OBS captura esta ventana por su titulo
    backgroundColor: '#00b140',
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  avatarWin.removeMenu();
  avatarWin.loadFile(path.join(__dirname, '..', 'renderer', 'avatar.html'));
  avatarWin.on('closed', () => { avatarWin = null; });
}

function send(channel, payload) {
  for (const w of [mainWin, avatarWin]) {
    if (w && !w.isDestroyed()) w.webContents.send(channel, payload);
  }
}

app.whenReady().then(() => {
  settings = new Settings(app.getPath('userData'), safeStorage);
  copilot = new Copilot(settings);

  // Reenviar los eventos del copiloto a las ventanas
  for (const ev of [
    'transcript-partial', 'transcript-final', 'translation', 'suggestions', 'suggestions-loading',
    'status', 'error', 'audio-chunk', 'audio-end', 'audio-stop', 'speaking', 'auto-spoke', 'auto-skipped',
    'avatar-join', 'avatar-leave', 'cost',
  ]) {
    copilot.on(ev, (payload) => send(ev, payload));
  }

  // Captura del "sonido de la computadora" (lo que dicen en Teams/Meet/Zoom) en Windows.
  session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
    desktopCapturer.getSources({ types: ['screen'] }).then((sources) => {
      callback({ video: sources[0], audio: 'loopback' });
    }).catch(() => callback({}));
  });

  ipcMain.handle('settings:get', () => settings.publicView());
  ipcMain.handle('settings:save', (_e, patch) => settings.update(patch));
  ipcMain.handle('listen:start', () => copilot.startListening());
  ipcMain.handle('listen:stop', () => copilot.stopListening());
  ipcMain.handle('demo:start', () => copilot.startDemo());
  ipcMain.on('listen:audio', (_e, b64) => copilot.sendAudio(b64));
  ipcMain.handle('suggest:now', () => copilot.requestSuggestions());
  ipcMain.handle('say:toEnglish', (_e, es) => copilot.toEnglish(es));
  ipcMain.handle('say:speak', (_e, { en, es }) => { copilot.speak(en, { es }); });
  ipcMain.handle('say:stop', () => copilot.stopSpeaking());
  ipcMain.handle('avatar:openWindow', () => openAvatarWindow());
  ipcMain.handle('avatar:start', async () => { openAvatarWindow(); return copilot.startAvatar(); });
  ipcMain.handle('avatar:stop', () => copilot.stopAvatar());
  ipcMain.handle('avatar:current', () => copilot.lastJoin || null);
  ipcMain.handle('cost:get', () => copilot.cost.summary());
  ipcMain.handle('open:external', (_e, url) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
  });

  createMainWindow();
});

app.on('before-quit', async () => { if (copilot) await copilot.shutdown(); });
app.on('window-all-closed', () => app.quit());

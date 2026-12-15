'use strict';
// Puente seguro entre las ventanas y el proceso principal. Las claves nunca llegan a las ventanas.
const { contextBridge, ipcRenderer } = require('electron');

const EVENTS = new Set([
  'transcript-partial', 'transcript-final', 'translation', 'suggestions', 'suggestions-loading',
  'status', 'error', 'audio-chunk', 'audio-end', 'audio-stop', 'speaking', 'auto-spoke', 'auto-skipped',
  'avatar-join', 'avatar-leave', 'cost',
]);

contextBridge.exposeInMainWorld('copiloto', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (patch) => ipcRenderer.invoke('settings:save', patch),
  startListening: () => ipcRenderer.invoke('listen:start'),
  stopListening: () => ipcRenderer.invoke('listen:stop'),
  startDemo: () => ipcRenderer.invoke('demo:start'),
  sendAudio: (b64) => ipcRenderer.send('listen:audio', b64),
  suggestNow: () => ipcRenderer.invoke('suggest:now'),
  toEnglish: (es) => ipcRenderer.invoke('say:toEnglish', es),
  speak: (en, es) => ipcRenderer.invoke('say:speak', { en, es }),
  stopSpeaking: () => ipcRenderer.invoke('say:stop'),
  openAvatarWindow: () => ipcRenderer.invoke('avatar:openWindow'),
  startAvatar: () => ipcRenderer.invoke('avatar:start'),
  stopAvatar: () => ipcRenderer.invoke('avatar:stop'),
  currentAvatar: () => ipcRenderer.invoke('avatar:current'),
  getCost: () => ipcRenderer.invoke('cost:get'),
  openExternal: (url) => ipcRenderer.invoke('open:external', url),
  on: (event, cb) => {
    if (!EVENTS.has(event)) throw new Error(`Evento desconocido: ${event}`);
    const fn = (_e, payload) => cb(payload);
    ipcRenderer.on(event, fn);
    return () => ipcRenderer.removeListener(event, fn);
  },
});

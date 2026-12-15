// Ventana del avatar: se une a la sala LiveKit donde LiveAvatar publica el video y el audio del avatar.
// - El video se muestra a pantalla completa (OBS captura esta ventana -> camara virtual).
// - El audio del avatar sale por el microfono virtual (VB-Cable), sincronizado con los labios.
(() => {
'use strict';
const api = window.copiloto;
const { findOutputByLabel, ensureDeviceLabels } = window.CopilotAudio;
const { Room, RoomEvent, Track } = window.LivekitClient;
const msg = document.getElementById('msg');
const video = document.getElementById('video');
let room = null;
let audioEls = [];

async function routeAudio(elm) {
  const settings = await api.getSettings();
  const dev = await findOutputByLabel(settings.outputDeviceLabel);
  if (dev && elm.setSinkId) await elm.setSinkId(dev.deviceId);
}

async function join({ livekitUrl, livekitToken }) {
  await leave();
  msg.textContent = 'Conectando avatar…';
  room = new Room({ adaptiveStream: false });
  room.on(RoomEvent.TrackSubscribed, async (track) => {
    if (track.kind === Track.Kind.Video) {
      track.attach(video);
      msg.textContent = '';
    } else if (track.kind === Track.Kind.Audio) {
      const elm = track.attach();
      elm.style.display = 'none';
      document.body.append(elm);
      audioEls.push(elm);
      try { await routeAudio(elm); } catch (e) { console.warn('No pude enviar el audio del avatar a VB-Cable', e); }
    }
  });
  room.on(RoomEvent.Disconnected, () => { msg.textContent = 'Avatar desconectado.'; });
  await room.connect(livekitUrl, livekitToken);
}

async function leave() {
  audioEls.forEach((e) => e.remove());
  audioEls = [];
  if (room) { await room.disconnect(); room = null; }
  video.srcObject = null;
  msg.textContent = 'Avatar apagado.';
}

api.on('avatar-join', (j) => join(j).catch((e) => { msg.textContent = `Error: ${e.message}`; }));
api.on('avatar-leave', () => leave());

(async () => {
  await ensureDeviceLabels();
  const current = await api.currentAvatar();
  if (current) join(current).catch((e) => { msg.textContent = `Error: ${e.message}`; });
})();
})();

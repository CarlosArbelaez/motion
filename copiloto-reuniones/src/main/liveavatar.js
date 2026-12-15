'use strict';
// "La cara": avatar de HeyGen LiveAvatar en modo LITE.
// En modo LITE nosotros ponemos el audio (la voz de ElevenLabs) y LiveAvatar mueve los labios del avatar.
// El video y el audio del avatar llegan por una sala LiveKit que se muestra en la ventana "Avatar",
// y esa ventana es la que OBS captura para la camara virtual.
const WebSocket = require('ws');
const { EventEmitter } = require('events');
const crypto = require('crypto');

const API = 'https://api.liveavatar.com';

class LiveAvatarSession extends EventEmitter {
  constructor({ apiKey, avatarId, sandbox, fetchImpl = fetch }) {
    super();
    this.apiKey = apiKey;
    this.avatarId = avatarId;
    this.sandbox = sandbox;
    this.fetch = fetchImpl;
    this.ws = null;
    this.connected = false;
    this.keepAlive = null;
    this.info = null;
  }

  async start() {
    if (!this.apiKey) throw new Error('Falta la clave de LiveAvatar (Configuración > Claves).');
    // 1) Token de sesion (con la clave de la cuenta)
    const tokRes = await this.fetch(`${API}/v1/sessions/token`, {
      method: 'POST',
      headers: { 'X-API-KEY': this.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'LITE',
        avatar_id: this.avatarId,
        is_sandbox: Boolean(this.sandbox),
        video_settings: { quality: 'high', encoding: 'H264' },
      }),
    });
    const tok = await tokRes.json().catch(() => ({}));
    if (!tokRes.ok || !tok.data) throw new Error(`LiveAvatar (token): ${tokRes.status} ${JSON.stringify(tok).slice(0, 200)}`);
    const sessionToken = tok.data.session_token;

    // 2) Iniciar la sesion (con el token de sesion)
    const startRes = await this.fetch(`${API}/v1/sessions/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${sessionToken}` },
    });
    const st = await startRes.json().catch(() => ({}));
    if (!startRes.ok || !st.data) throw new Error(`LiveAvatar (inicio): ${startRes.status} ${JSON.stringify(st).slice(0, 200)}`);
    this.info = { ...st.data, session_token: sessionToken };

    // 3) WebSocket de control: por aqui mandamos el audio
    if (!st.data.ws_url) throw new Error('LiveAvatar no devolvio ws_url (revisa que el modo sea LITE).');
    this.ws = new WebSocket(st.data.ws_url);
    this.ws.on('message', (raw) => {
      let ev; try { ev = JSON.parse(raw.toString()); } catch { return; }
      if (ev.type === 'session.state_updated') {
        const state = ev.state || (ev.payload && ev.payload.state);
        this.connected = state === 'connected';
        this.emit('status', this.connected ? 'conectado' : state);
      } else if (ev.type === 'agent.speak_ended' || ev.type === 'agent.speak_interrupted') {
        this.emit('speak-ended');
      } else if (ev.type === 'error') {
        this.emit('error', new Error(ev.message || 'error de LiveAvatar'));
      }
    });
    this.ws.on('close', () => { this.connected = false; this.emit('status', 'desconectado'); });
    this.ws.on('error', (e) => this.emit('error', e));
    this.keepAlive = setInterval(() => this.send({ type: 'session.keep_alive' }), 60_000);

    // Lo que necesita la ventana del avatar para ver y oir al avatar
    return { livekitUrl: st.data.livekit_url, livekitToken: st.data.livekit_client_token, sessionId: st.data.session_id };
  }

  send(obj) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ event_id: crypto.randomUUID(), ...obj }));
    }
  }

  // Audio PCM 16 bits, 24 kHz, mono. Se manda en trozos de ~1 s y se cierra con speak_end.
  speakChunk(buf) { this.send({ type: 'agent.speak', audio: buf.toString('base64') }); }
  speakEnd() { this.send({ type: 'agent.speak_end' }); }
  interrupt() { this.send({ type: 'agent.interrupt' }); }

  async stop() {
    clearInterval(this.keepAlive);
    try {
      if (this.info) {
        await this.fetch(`${API}/v1/sessions/stop`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${this.info.session_token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: this.info.session_id, reason: 'USER_CLOSED' }),
        });
      }
    } catch { /* si falla, la sesion se cierra sola por inactividad */ }
    if (this.ws) { try { this.ws.close(); } catch { /* nada */ } }
    this.ws = null; this.connected = false; this.info = null;
  }
}

module.exports = { LiveAvatarSession };

'use strict';
// "El oido": transcribe en tiempo real el ingles de la reunion con ElevenLabs Scribe v2 Realtime.
// Recibe audio PCM 16 bits, 16 kHz, mono (en base64) desde la ventana.
const WebSocket = require('ws');
const { EventEmitter } = require('events');

const URL = 'wss://api.elevenlabs.io/v1/speech-to-text/realtime';

function buildUrl({ language = 'en' } = {}) {
  const q = new URLSearchParams({
    model_id: 'scribe_v2_realtime',
    audio_format: 'pcm_16000',
    language_code: language,
    commit_strategy: 'vad',
    vad_silence_threshold_secs: '0.8',
    filter_background_audio: 'true',
  });
  return `${URL}?${q.toString()}`;
}

class ScribeClient extends EventEmitter {
  constructor(apiKey) {
    super();
    this.apiKey = apiKey;
    this.ws = null;
    this.open = false;
  }

  start() {
    if (!this.apiKey) throw new Error('Falta la clave de ElevenLabs (Configuración > Claves).');
    this.ws = new WebSocket(buildUrl(), { headers: { 'xi-api-key': this.apiKey } });
    this.ws.on('open', () => { this.open = true; this.emit('status', 'escuchando'); });
    this.ws.on('message', (raw) => {
      let msg;
      try { msg = JSON.parse(raw.toString()); } catch { return; }
      switch (msg.message_type) {
        case 'session_started': this.emit('status', 'escuchando'); break;
        case 'partial_transcript': if (msg.text) this.emit('partial', msg.text); break;
        case 'committed_transcript': if (msg.text && msg.text.trim()) this.emit('final', msg.text.trim()); break;
        default:
          if (/error|rate_limited/i.test(msg.message_type || '')) this.emit('error', new Error(msg.error || msg.message_type));
      }
    });
    this.ws.on('close', () => { this.open = false; this.emit('status', 'detenido'); });
    this.ws.on('error', (err) => this.emit('error', err));
  }

  sendAudio(base64Pcm16k) {
    if (!this.open) return;
    this.ws.send(JSON.stringify({ message_type: 'input_audio_chunk', audio_base_64: base64Pcm16k }));
  }

  stop() {
    if (this.ws) { try { this.ws.close(); } catch { /* nada */ } }
    this.ws = null; this.open = false;
  }
}

module.exports = { ScribeClient, buildUrl };

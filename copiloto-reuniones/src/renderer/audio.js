// Audio de la ventana: escuchar la reunion y reproducir la voz hacia el microfono virtual.
(() => {
'use strict';

function toBase64(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function fromBase64(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

async function ensureDeviceLabels() {
  // Sin un permiso de microfono, Windows no muestra los nombres de los dispositivos.
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: true });
    s.getTracks().forEach((t) => t.stop());
  } catch { /* sin microfono: seguimos */ }
}

async function listDevices() {
  const all = await navigator.mediaDevices.enumerateDevices();
  return {
    outputs: all.filter((d) => d.kind === 'audiooutput'),
    inputs: all.filter((d) => d.kind === 'audioinput'),
  };
}

async function findOutputByLabel(label) {
  const { outputs } = await listDevices();
  const want = String(label || '').toLowerCase();
  return outputs.find((d) => d.label.toLowerCase().includes(want)) || null;
}

class MeetingCapture {
  constructor(onChunk) { this.onChunk = onChunk; this.ctx = null; this.stream = null; this.level = 0; }

  async start(source) {
    await this.stop();
    if (source === 'system') {
      // "Sonido de la computadora": lo que suena en tus audifonos (Teams, Meet, Zoom).
      this.stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      this.stream.getVideoTracks().forEach((t) => t.stop());
      if (!this.stream.getAudioTracks().length) throw new Error('Windows no entrego el sonido de la computadora.');
    } else {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: { exact: source }, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    }
    this.ctx = new AudioContext({ sampleRate: 16000 });
    await this.ctx.audioWorklet.addModule('pcm-worklet.js');
    const src = this.ctx.createMediaStreamSource(new MediaStream(this.stream.getAudioTracks()));
    const node = new AudioWorkletNode(this.ctx, 'pcm16-writer');
    node.port.onmessage = (e) => {
      const samples = new Int16Array(e.data);
      let peak = 0;
      for (let i = 0; i < samples.length; i += 8) peak = Math.max(peak, Math.abs(samples[i]));
      this.level = peak / 32768;
      this.onChunk(toBase64(e.data));
    };
    const mute = this.ctx.createGain();
    mute.gain.value = 0;
    src.connect(node).connect(mute).connect(this.ctx.destination);
  }

  async stop() {
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    if (this.ctx) await this.ctx.close().catch(() => {});
    this.stream = null; this.ctx = null; this.level = 0;
  }
}

// Reproduce PCM 16 bits / 24 kHz en el microfono virtual (y opcionalmente en tus parlantes).
class VoicePlayer {
  constructor() { this.targets = []; }

  async configure({ outputLabel, monitor }) {
    for (const t of this.targets) await t.ctx.close().catch(() => {});
    this.targets = [];
    const dev = await findOutputByLabel(outputLabel);
    const main = new AudioContext({ sampleRate: 24000 });
    let routed = false;
    if (dev && main.setSinkId) {
      await main.setSinkId(dev.deviceId);
      routed = true;
    }
    this.targets.push({ ctx: main, next: 0 });
    if (monitor && routed) this.targets.push({ ctx: new AudioContext({ sampleRate: 24000 }), next: 0 });
    return { routed, deviceLabel: dev ? dev.label : null };
  }

  play(b64, sampleRate = 24000) {
    const pcm = new Int16Array(fromBase64(b64));
    for (const t of this.targets) {
      const buf = t.ctx.createBuffer(1, pcm.length, sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < pcm.length; i++) ch[i] = pcm[i] / 32768;
      const src = t.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(t.ctx.destination);
      const at = Math.max(t.ctx.currentTime + 0.05, t.next);
      src.start(at);
      t.next = at + buf.duration;
      t.sources = (t.sources || []).concat(src);
    }
  }

  stop() {
    for (const t of this.targets) {
      (t.sources || []).forEach((s) => { try { s.stop(); } catch { /* ya termino */ } });
      t.sources = []; t.next = 0;
    }
  }
}

window.CopilotAudio = { MeetingCapture, VoicePlayer, listDevices, ensureDeviceLabels, findOutputByLabel };
})();

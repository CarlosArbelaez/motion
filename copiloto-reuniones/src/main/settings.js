'use strict';
// Guarda la configuracion de la app en la carpeta de datos del usuario.
// Las claves (API keys) se cifran con el sistema de Windows cuando esta disponible.
const fs = require('fs');
const path = require('path');

const SECRET_KEYS = ['anthropicApiKey', 'elevenLabsApiKey', 'liveAvatarApiKey'];

const DEFAULTS = {
  anthropicApiKey: '',
  elevenLabsApiKey: '',
  liveAvatarApiKey: '',

  // Claude
  claudeModel: 'claude-opus-5-5',
  claudeEffort: 'low',

  // Voz (fase 1): voz generica masculina "Eric" de ElevenLabs. Luego se cambia por la voz clonada.
  voiceId: 'cjVigY5qzO86Huf0OWal',
  ttsModel: 'eleven_flash_v2_5',

  // Audio
  outputDeviceLabel: 'CABLE Input', // microfono virtual de VB-Cable
  monitorOnSpeakers: false, // escucharte tambien en tus parlantes/audifonos
  captureSource: 'system', // 'system' = sonido de la computadora; o el deviceId de una entrada

  // Persona y reglas
  myName: 'Tato',
  profile: '',
  authorizedTopics: ['saludo', 'presentacion personal', 'pedir que repitan', 'pedir tiempo para revisar'],
  autoMode: false,
  disclosurePhrase:
    "Quick note before we start: I'm using an AI assistant to help me with real-time translation in this meeting.",

  // Avatar (fase 2): avatar generico masculino "Wayne" de LiveAvatar en modo LITE.
  avatarEnabled: false,
  avatarId: 'dd73ea75-1218-4ef3-92ce-606d5f7fbc0a',
  avatarSandbox: true, // sandbox = gratis, ~1 minuto por sesion, solo Wayne
};

class Settings {
  constructor(dir, safeStorage) {
    this.file = path.join(dir, 'configuracion.json');
    this.safe = safeStorage && safeStorage.isEncryptionAvailable() ? safeStorage : null;
    this.data = { ...DEFAULTS };
    this.load();
    this.applyEnv();
  }

  load() {
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      for (const k of Object.keys(raw)) {
        if (SECRET_KEYS.includes(k) && raw[k] && raw[k].enc) {
          this.data[k] = this.safe ? this.safe.decryptString(Buffer.from(raw[k].enc, 'base64')) : '';
        } else {
          this.data[k] = raw[k];
        }
      }
    } catch {
      /* primera vez: se usan los valores por defecto */
    }
  }

  // Para desarrollo: permite poner las claves en variables de entorno.
  applyEnv() {
    const env = process.env;
    if (!this.data.anthropicApiKey && env.ANTHROPIC_API_KEY) this.data.anthropicApiKey = env.ANTHROPIC_API_KEY;
    if (!this.data.elevenLabsApiKey && env.ELEVENLABS_API_KEY) this.data.elevenLabsApiKey = env.ELEVENLABS_API_KEY;
    if (!this.data.liveAvatarApiKey && env.LIVEAVATAR_API_KEY) this.data.liveAvatarApiKey = env.LIVEAVATAR_API_KEY;
  }

  save() {
    const out = {};
    for (const [k, v] of Object.entries(this.data)) {
      if (SECRET_KEYS.includes(k)) {
        out[k] = v && this.safe ? { enc: this.safe.encryptString(v).toString('base64') } : v && !this.safe ? v : '';
      } else {
        out[k] = v;
      }
    }
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(this.file, JSON.stringify(out, null, 2));
  }

  get(k) { return this.data[k]; }

  update(patch) {
    for (const [k, v] of Object.entries(patch || {})) {
      if (!(k in DEFAULTS)) continue;
      this.data[k] = v;
    }
    this.save();
    return this.publicView();
  }

  // Lo que ve la ventana: nunca las claves completas.
  publicView() {
    const view = { ...this.data };
    for (const k of SECRET_KEYS) {
      const v = this.data[k];
      view[k] = v ? `••••${v.slice(-4)}` : '';
      view[`${k}Set`] = Boolean(v);
    }
    return view;
  }
}

module.exports = { Settings, DEFAULTS, SECRET_KEYS };

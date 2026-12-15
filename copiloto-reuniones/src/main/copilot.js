'use strict';
// El "cerebro" de la app: une el oido (Scribe), Claude, la voz (ElevenLabs) y la cara (LiveAvatar).
// No depende de Electron, asi se puede probar por separado.
const { EventEmitter } = require('events');
const { ScribeClient } = require('./scribe');
const { ClaudeService } = require('./claude');
const { streamSpeech, SAMPLE_RATE } = require('./tts');
const { LiveAvatarSession } = require('./liveavatar');
const { CostMeter } = require('./prices');
const { checkText, canAutoSpeak } = require('./guard');
const { runDemo } = require('./demo');

const AUTO_COOLDOWN_MS = 15_000;

class Copilot extends EventEmitter {
  constructor(settings, deps = {}) {
    super();
    this.settings = settings;
    this.cost = new CostMeter();
    this.claude = deps.claude || new ClaudeService(settings, this.cost);
    this.fetch = deps.fetch || fetch;
    this.lines = []; // { id, speaker: 'ellos'|'yo', en, es }
    this.nextId = 1;
    this.scribe = null;
    this.avatar = null;
    this.stopDemo = null;
    this.listeningSince = 0;
    this.lastAutoAt = 0;
    this.speaking = false;
    this.suggestTimer = null;
    this.speakAbort = null;
  }

  // ---------- Escuchar la reunion ----------
  startListening() {
    this.stopListening();
    this.scribe = new ScribeClient(this.settings.get('elevenLabsApiKey'));
    this.scribe.on('partial', (t) => this.emit('transcript-partial', t));
    this.scribe.on('final', (t) => this.onFinal({ en: t }));
    this.scribe.on('status', (s) => this.emit('status', { oido: s }));
    this.scribe.on('error', (e) => this.emit('error', `Oído: ${e.message}`));
    this.scribe.start();
    this.listeningSince = Date.now();
  }

  sendAudio(b64) { if (this.scribe) this.scribe.sendAudio(b64); }

  stopListening() {
    if (this.scribe) {
      this.scribe.stop();
      this.cost.addStt((Date.now() - this.listeningSince) / 1000);
      this.scribe = null;
      this.emitCost();
    }
    if (this.stopDemo) { this.stopDemo(); this.stopDemo = null; }
  }

  startDemo() {
    this.stopListening();
    this.emit('status', { oido: 'demo' });
    this.stopDemo = runDemo((kind, payload) => {
      if (kind === 'partial') this.emit('transcript-partial', payload);
      else this.onFinal(payload, { demo: true });
    });
  }

  async onFinal({ en, es, analysis }, { demo = false } = {}) {
    const line = { id: this.nextId++, speaker: 'ellos', en, es: es || '' };
    this.lines.push(line);
    if (this.lines.length > 200) this.lines.shift();
    this.emit('transcript-final', line);

    if (demo) {
      this.emit('translation', { id: line.id, es });
      if (analysis) this.handleAnalysis(analysis, line.id);
      return;
    }
    try {
      line.es = await this.claude.translateToSpanish(en);
      this.emit('translation', { id: line.id, es: line.es });
      this.emitCost();
    } catch (e) {
      this.emit('error', `Traducción: ${e.message}`);
    }
    // Sugerir respuestas cuando parece que le hablan a Tato (pregunta o lo nombran).
    const name = String(this.settings.get('myName') || '').toLowerCase();
    if (/\?\s*$/.test(en) || (name && en.toLowerCase().includes(name))) this.scheduleSuggestions();
  }

  scheduleSuggestions() {
    clearTimeout(this.suggestTimer);
    this.suggestTimer = setTimeout(() => this.requestSuggestions(), 900);
  }

  async requestSuggestions() {
    if (!this.lines.length) return;
    const forId = this.lines[this.lines.length - 1].id;
    this.emit('suggestions-loading', true);
    try {
      const analysis = await this.claude.suggestReplies(this.lines);
      this.handleAnalysis(analysis, forId);
      this.emitCost();
    } catch (e) {
      this.emit('error', `Sugerencias: ${e.message}`);
    } finally {
      this.emit('suggestions-loading', false);
    }
  }

  handleAnalysis(analysis, forId) {
    const sugerencias = (analysis.sugerencias || []).map((s) => ({ ...s, guard: checkText(`${s.en} ${s.es}`) }));
    this.emit('suggestions', { ...analysis, sugerencias, forId });

    // Modo automatico: solo temas autorizados, sin fechas/dinero/decisiones, sin informacion inventada.
    if (!analysis.dirigido_a_mi || this.speaking) return;
    if (Date.now() - this.lastAutoAt < AUTO_COOLDOWN_MS) return;
    const first = sugerencias.find((s) => s.tipo === 'respuesta') || sugerencias[0];
    const verdict = canAutoSpeak({
      autoMode: this.settings.get('autoMode'),
      topic: analysis.tema,
      authorizedTopics: this.settings.get('authorizedTopics'),
      suggestion: first,
    });
    if (verdict.ok) {
      this.lastAutoAt = Date.now();
      this.emit('auto-spoke', { en: first.en, es: first.es, tema: analysis.tema });
      this.speak(first.en, { es: first.es });
    } else if (this.settings.get('autoMode')) {
      this.emit('auto-skipped', verdict.why);
    }
  }

  // ---------- "Lo digo yo" ----------
  async toEnglish(spanish) {
    const out = await this.claude.toEnglish(spanish, this.lines);
    this.emitCost();
    const guard = checkText(`${spanish} ${out.en}`);
    return { ...out, guard };
  }

  // ---------- Hablar ----------
  async speak(english, { es = '' } = {}) {
    const text = String(english || '').trim();
    if (!text) return;
    if (!this.settings.get('elevenLabsApiKey')) {
      this.emit('error', 'Para que suene la voz falta la clave de ElevenLabs (Configuración > Claves).');
      return;
    }
    if (this.speaking) this.stopSpeaking();
    this.speaking = true;
    const mine = { id: this.nextId++, speaker: 'yo', en: text, es };
    this.lines.push(mine);
    this.emit('transcript-final', mine);
    this.emit('speaking', true);
    const ctrl = new AbortController();
    this.speakAbort = ctrl;
    const useAvatar = this.avatar && this.avatar.connected;
    try {
      this.cost.addTts(text.length);
      let pending = Buffer.alloc(0);
      const oneSecond = SAMPLE_RATE * 2;
      for await (const buf of streamSpeech({
        apiKey: this.settings.get('elevenLabsApiKey'),
        voiceId: this.settings.get('voiceId'),
        modelId: this.settings.get('ttsModel'),
        text,
        fetchImpl: (url, opts) => this.fetch(url, { ...opts, signal: ctrl.signal }),
      })) {
        if (ctrl.signal.aborted) break;
        if (useAvatar) {
          // El avatar recibe trozos de ~1 s; su audio sale por la ventana del avatar hacia VB-Cable.
          pending = Buffer.concat([pending, buf]);
          while (pending.length >= oneSecond) {
            this.avatar.speakChunk(pending.subarray(0, oneSecond));
            pending = pending.subarray(oneSecond);
          }
        } else {
          this.emit('audio-chunk', { pcm: buf.toString('base64'), sampleRate: SAMPLE_RATE });
        }
      }
      if (useAvatar) {
        if (pending.length) this.avatar.speakChunk(pending);
        this.avatar.speakEnd();
        this.cost.addAvatar(text.length / 15); // ~15 caracteres por segundo hablado
      } else {
        this.emit('audio-end');
      }
    } catch (e) {
      if (!ctrl.signal.aborted) this.emit('error', `Voz: ${e.message}`);
    } finally {
      this.speaking = false;
      this.speakAbort = null;
      this.emit('speaking', false);
      this.emitCost();
    }
  }

  stopSpeaking() {
    if (this.speakAbort) this.speakAbort.abort();
    if (this.avatar) this.avatar.interrupt();
    this.emit('audio-stop');
  }

  // ---------- Avatar ----------
  async startAvatar() {
    await this.stopAvatar();
    this.avatar = new LiveAvatarSession({
      apiKey: this.settings.get('liveAvatarApiKey'),
      avatarId: this.settings.get('avatarId'),
      sandbox: this.settings.get('avatarSandbox'),
      fetchImpl: this.fetch,
    });
    this.avatar.on('status', (s) => this.emit('status', { cara: s }));
    this.avatar.on('error', (e) => this.emit('error', `Avatar: ${e.message}`));
    const join = await this.avatar.start();
    this.lastJoin = join;
    this.emit('avatar-join', join);
    return join;
  }

  async stopAvatar() {
    if (this.avatar) {
      await this.avatar.stop();
      this.avatar = null;
      this.lastJoin = null;
      this.emit('avatar-leave');
      this.emit('status', { cara: 'apagada' });
    }
  }

  emitCost() { this.emit('cost', this.cost.summary()); }

  async shutdown() {
    this.stopListening();
    this.stopSpeaking();
    await this.stopAvatar();
  }
}

module.exports = { Copilot };

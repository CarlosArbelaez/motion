'use strict';
// Precios confirmados el 15-dic-2026 en las paginas oficiales.
// Sirven para mostrar en la app un costo aproximado de la sesion.
// ElevenLabs: https://elevenlabs.io/pricing/api
// LiveAvatar: https://docs.liveavatar.com/docs/faq/credits.md
// Claude: tabla de precios publicada por Anthropic (dic-2026).
const PRICES = {
  ttsFlashPer1kChars: 0.04, // USD, Flash/Turbo
  sttRealtimePerHour: 0.22, // USD, Scribe v2 Realtime
  liveAvatarLitePerMinute: 0.095, // USD, 1 credito/min en modo LITE (precio por credito extra del plan Essential)
  claude: {
    'claude-opus-5-5': { inPerM: 4.0, outPerM: 20.0 },
    'claude-sonnet-5-5': { inPerM: 2.0, outPerM: 10.0 },
    'claude-haiku-5-5': { inPerM: 0.1, outPerM: 0.5 },
  },
};

function claudeCost(model, inputTokens, outputTokens) {
  const p = PRICES.claude[model] || PRICES.claude['claude-opus-5-5'];
  return (inputTokens / 1e6) * p.inPerM + (outputTokens / 1e6) * p.outPerM;
}

class CostMeter {
  constructor() { this.reset(); }
  reset() {
    this.ttsChars = 0; this.sttSeconds = 0; this.avatarSeconds = 0; this.claudeUsd = 0;
  }
  addTts(chars) { this.ttsChars += chars; }
  addStt(seconds) { this.sttSeconds += seconds; }
  addAvatar(seconds) { this.avatarSeconds += seconds; }
  addClaude(model, usage) {
    if (!usage) return;
    this.claudeUsd += claudeCost(model, usage.input_tokens || 0, usage.output_tokens || 0);
  }
  summary() {
    const voz = (this.ttsChars / 1000) * PRICES.ttsFlashPer1kChars;
    const oido = (this.sttSeconds / 3600) * PRICES.sttRealtimePerHour;
    const avatar = (this.avatarSeconds / 60) * PRICES.liveAvatarLitePerMinute;
    const claude = this.claudeUsd;
    return { voz, oido, avatar, claude, total: voz + oido + avatar + claude };
  }
}

module.exports = { PRICES, CostMeter, claudeCost };

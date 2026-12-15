'use strict';
// Filtro de seguridad: detecta si un texto compromete fechas, dinero o decisiones.
// Se usa para:
//  - bloquear el modo automatico (nunca habla solo si el texto toca estos temas)
//  - pedir confirmacion a Tato antes de decir algo asi en modo manual
// Es intencionalmente estricto: prefiere un falso positivo (pedir confirmacion de mas)
// a dejar pasar un compromiso.

const RULES = [
  {
    reason: 'dinero',
    patterns: [
      /[$€£]\s?\d/,
      /\d[\d.,]*\s?(usd|eur|cop|mxn|k|m|mil|millones?|dollars?|bucks|euros?|pesos?)\b/i,
      /\b(price|pricing|cost|costs|budget|invoice|payment|pay|paid|fee|fees|discount|quote|salary|rate|refund|money)\b/i,
      /\b(precio|costo|coste|presupuesto|factura|pago|pagar|pagamos|descuento|cotizaci[oó]n|salario|tarifa|dinero|reembolso)\b/i,
    ],
  },
  {
    reason: 'fechas o plazos',
    patterns: [
      /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
      /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d/i,
      /\b\d{1,2}(st|nd|rd|th)?\s+(of\s+)?(january|february|march|april|june|july|august|september|october|november|december)\b/i,
      /\b(tomorrow|tonight|next (week|month|quarter|year)|end of (the )?(day|week|month)|eod|eow|deadline|due date|by (then|the end))\b/i,
      /\b\d{1,2}[/-]\d{1,2}([/-]\d{2,4})?\b/,
      /\b(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i,
      /\b(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b/i,
      /\b(ma[nñ]ana|pasado ma[nñ]ana|la pr[oó]xima semana|el pr[oó]ximo mes|fecha l[ií]mite|plazo|fin de mes)\b/i,
    ],
  },
  {
    reason: 'decisiones o compromisos',
    patterns: [
      /\b(i|we)\s*(will|'ll|’ll)\s+(deliver|send|pay|sign|approve|commit|guarantee|ship|have it|hire|cancel|buy|accept)\b/i,
      /\b(i|we)\s+(agree|approve|accept|promise|guarantee|commit|confirm|decided?)\b/i,
      /\b(agreed|approved|deal|it'?s a deal|let'?s go with|count on (me|us)|you have my word|consider it done)\b/i,
      /\b(acepto|aceptamos|apruebo|aprobado|aprobamos|prometo|garantizo|me comprometo|nos comprometemos|firmo|firmamos|decid[ií]|decidimos|trato hecho|cuenta con(migo)?)\b/i,
    ],
  },
];

function checkText(text) {
  const t = String(text || '');
  const reasons = [];
  for (const rule of RULES) {
    if (rule.patterns.some((p) => p.test(t))) reasons.push(rule.reason);
  }
  return { ok: reasons.length === 0, reasons };
}

// Decide si el modo automatico puede decir una sugerencia sin preguntar.
// Todas las condiciones deben cumplirse.
function canAutoSpeak({ autoMode, topic, authorizedTopics, suggestion }) {
  if (!autoMode) return { ok: false, why: 'El modo automático está apagado.' };
  if (!suggestion || !suggestion.en) return { ok: false, why: 'No hay sugerencia.' };
  const topics = (authorizedTopics || []).map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (!topic || !topics.includes(String(topic).trim().toLowerCase())) {
    return { ok: false, why: 'El tema no está en tu lista de temas autorizados.' };
  }
  if (!suggestion.uses_only_known_info) {
    return { ok: false, why: 'La respuesta necesita información que no está confirmada.' };
  }
  const g1 = checkText(suggestion.en);
  const g2 = checkText(suggestion.es);
  const reasons = [...new Set([...g1.reasons, ...g2.reasons])];
  if (reasons.length) return { ok: false, why: `Toca ${reasons.join(', ')}: lo decides tú.` };
  return { ok: true, why: '' };
}

module.exports = { checkText, canAutoSpeak };

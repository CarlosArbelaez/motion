'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { checkText, canAutoSpeak } = require('../src/main/guard');

test('frases seguras pasan', () => {
  for (const t of [
    "Hi everyone, I'm Tato. Thanks for having me.",
    'Sorry, could you repeat that, please?',
    'Let me look into that and get back to you.',
    'Dame un momento, por favor.',
  ]) assert.ok(checkText(t).ok, t);
});

test('dinero se detecta', () => {
  for (const t of ['We can do it for $5,000', 'The budget is tight', 'Son 3 millones de pesos', 'el precio final']) {
    assert.deepStrictEqual(checkText(t).reasons.includes('dinero'), true, t);
  }
});

test('fechas se detectan', () => {
  for (const t of ['I can send it by Friday', 'next week works', 'el 15/01', 'lo tengo para el lunes', 'mañana lo envío']) {
    assert.ok(checkText(t).reasons.includes('fechas o plazos'), t);
  }
});

test('compromisos y decisiones se detectan', () => {
  for (const t of ['I agree with the proposal', "We'll sign the contract", "It's a deal", 'Acepto la propuesta', 'nos comprometemos']) {
    assert.ok(checkText(t).reasons.includes('decisiones o compromisos'), t);
  }
});

const base = {
  autoMode: true,
  topic: 'presentacion personal',
  authorizedTopics: ['Presentacion personal', 'saludo'],
  suggestion: { es: 'Hola, soy Tato.', en: "Hi, I'm Tato.", uses_only_known_info: true },
};

test('modo automatico: solo con todo en regla', () => {
  assert.strictEqual(canAutoSpeak(base).ok, true);
  assert.strictEqual(canAutoSpeak({ ...base, autoMode: false }).ok, false);
  assert.strictEqual(canAutoSpeak({ ...base, topic: 'precios' }).ok, false);
  assert.strictEqual(canAutoSpeak({ ...base, topic: null }).ok, false);
  assert.strictEqual(canAutoSpeak({ ...base, suggestion: { ...base.suggestion, uses_only_known_info: false } }).ok, false);
  assert.strictEqual(canAutoSpeak({ ...base, suggestion: { es: 'Sí, el viernes', en: 'Yes, by Friday', uses_only_known_info: true } }).ok, false);
});

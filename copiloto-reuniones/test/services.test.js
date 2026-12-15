'use strict';
// Pruebas con servidores falsos: nada sale a internet y no se gasta nada.
const test = require('node:test');
const assert = require('node:assert');
const { WebSocketServer } = require('ws');
const { streamSpeech } = require('../src/main/tts');
const { buildUrl } = require('../src/main/scribe');
const { LiveAvatarSession } = require('../src/main/liveavatar');
const { ClaudeService } = require('../src/main/claude');
const { CostMeter } = require('../src/main/prices');
const { Copilot } = require('../src/main/copilot');

function fakeSettings(extra = {}) {
  const data = {
    anthropicApiKey: 'sk-test', elevenLabsApiKey: 'el-test', liveAvatarApiKey: 'la-test',
    claudeModel: 'claude-opus-5-5', claudeEffort: 'low', voiceId: 'voz', ttsModel: 'eleven_flash_v2_5',
    myName: 'Tato', profile: '', authorizedTopics: ['saludo'], autoMode: false,
    avatarId: 'dd73ea75-1218-4ef3-92ce-606d5f7fbc0a', avatarSandbox: true, ...extra,
  };
  return { get: (k) => data[k], data };
}

function pcmResponse(bytes, pieces = [3, 5, 1000, 47999]) {
  // Respuesta de streaming partida en trozos impares a proposito.
  const buf = Buffer.alloc(bytes, 1);
  let i = 0;
  const parts = [];
  for (const p of pieces) { if (i < bytes) { parts.push(buf.subarray(i, Math.min(bytes, i + p))); i += p; } }
  if (i < bytes) parts.push(buf.subarray(i));
  return {
    ok: true, status: 200,
    body: (async function* () { for (const p of parts) yield p; })(),
  };
}

test('ElevenLabs: pide PCM 24 kHz y entrega trozos de bytes pares', async () => {
  let seen;
  const fetchImpl = async (url, opts) => { seen = { url, opts }; return pcmResponse(60000); };
  let total = 0;
  for await (const b of streamSpeech({ apiKey: 'k', voiceId: 'abc', modelId: 'eleven_flash_v2_5', text: 'hi', fetchImpl })) {
    assert.strictEqual(b.length % 2, 0);
    total += b.length;
  }
  assert.strictEqual(total, 60000);
  assert.match(seen.url, /text-to-speech\/abc\/stream\?output_format=pcm_24000/);
  assert.strictEqual(seen.opts.headers['xi-api-key'], 'k');
  assert.deepStrictEqual(JSON.parse(seen.opts.body).model_id, 'eleven_flash_v2_5');
});

test('Scribe: URL con modelo realtime, PCM 16 kHz, ingles y VAD', () => {
  const u = new URL(buildUrl());
  assert.strictEqual(u.searchParams.get('model_id'), 'scribe_v2_realtime');
  assert.strictEqual(u.searchParams.get('audio_format'), 'pcm_16000');
  assert.strictEqual(u.searchParams.get('language_code'), 'en');
  assert.strictEqual(u.searchParams.get('commit_strategy'), 'vad');
});

async function withLiveAvatarServer(fn) {
  const wss = new WebSocketServer({ port: 0 });
  await new Promise((r) => wss.on('listening', r));
  const port = wss.address().port;
  const received = [];
  wss.on('connection', (sock) => {
    sock.send(JSON.stringify({ type: 'session.state_updated', state: 'connected' }));
    sock.on('message', (m) => received.push(JSON.parse(m.toString())));
  });
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    calls.push({ url, opts });
    if (url.endsWith('/v1/sessions/token')) return { ok: true, status: 200, json: async () => ({ code: 100, data: { session_id: 's1', session_token: 'jwt' } }) };
    if (url.endsWith('/v1/sessions/start')) return { ok: true, status: 201, json: async () => ({ code: 100, data: { session_id: 's1', livekit_url: 'wss://lk', livekit_client_token: 'lkt', ws_url: `ws://127.0.0.1:${port}` } }) };
    if (url.endsWith('/v1/sessions/stop')) return { ok: true, status: 200, json: async () => ({}) };
    if (url.includes('text-to-speech')) return pcmResponse(24000 * 2 * 2 + 100); // ~2 s de audio
    throw new Error(`url inesperada ${url}`);
  };
  try { await fn({ fetchImpl, calls, received }); } finally { wss.close(); }
}

test('LiveAvatar LITE: token, inicio, websocket y audio en trozos de ~1 s', async () => {
  await withLiveAvatarServer(async ({ fetchImpl, calls, received }) => {
    const s = new LiveAvatarSession({ apiKey: 'la', avatarId: 'wayne', sandbox: true, fetchImpl });
    const connected = new Promise((r) => s.on('status', (st) => st === 'conectado' && r()));
    const join = await s.start();
    await connected;
    assert.deepStrictEqual(join, { livekitUrl: 'wss://lk', livekitToken: 'lkt', sessionId: 's1' });
    const tokenBody = JSON.parse(calls[0].opts.body);
    assert.strictEqual(tokenBody.mode, 'LITE');
    assert.strictEqual(tokenBody.is_sandbox, true);
    assert.strictEqual(calls[0].opts.headers['X-API-KEY'], 'la');
    assert.strictEqual(calls[1].opts.headers.Authorization, 'Bearer jwt');

    s.speakChunk(Buffer.alloc(48000));
    s.speakEnd();
    await new Promise((r) => setTimeout(r, 100));
    assert.strictEqual(received[0].type, 'agent.speak');
    assert.ok(received[0].event_id);
    assert.strictEqual(Buffer.from(received[0].audio, 'base64').length, 48000);
    assert.strictEqual(received[1].type, 'agent.speak_end');
    await s.stop();
    assert.ok(calls.some((c) => c.url.endsWith('/v1/sessions/stop')));
  });
});

test('Copiloto: con avatar conectado la voz va al avatar, no a la ventana', async () => {
  await withLiveAvatarServer(async ({ fetchImpl, received }) => {
    const cp = new Copilot(fakeSettings(), { fetch: fetchImpl, claude: {} });
    const windowAudio = [];
    cp.on('audio-chunk', (c) => windowAudio.push(c));
    await cp.startAvatar();
    await new Promise((r) => setTimeout(r, 100));
    await cp.speak('Hello there');
    await new Promise((r) => setTimeout(r, 100));
    const speaks = received.filter((e) => e.type === 'agent.speak');
    assert.strictEqual(speaks.length, 3); // 1 s + 1 s + resto
    assert.strictEqual(received.at(-1).type, 'agent.speak_end');
    assert.strictEqual(windowAudio.length, 0);
    await cp.shutdown();
  });
});

test('Copiloto: sin avatar la voz va a la ventana (VB-Cable)', async () => {
  const fetchImpl = async () => pcmResponse(10000);
  const cp = new Copilot(fakeSettings(), { fetch: fetchImpl, claude: {} });
  const chunks = [];
  let ended = false;
  cp.on('audio-chunk', (c) => chunks.push(c));
  cp.on('audio-end', () => { ended = true; });
  await cp.speak('Hello');
  assert.ok(chunks.length > 0);
  assert.ok(ended);
  assert.strictEqual(cp.lines.at(-1).speaker, 'yo');
  assert.ok(cp.cost.summary().voz > 0);
});

test('Copiloto: el modo automatico respeta temas y reglas', async () => {
  const settings = fakeSettings({ autoMode: true, authorizedTopics: ['saludo'] });
  const cp = new Copilot(settings, { fetch: async () => pcmResponse(100), claude: {} });
  const spoken = [];
  cp.speak = async (en) => { spoken.push(en); };
  const skipped = [];
  cp.on('auto-skipped', (w) => skipped.push(w));
  const s = (en) => ({ es: 'x', en, tipo: 'respuesta', uses_only_known_info: true });

  cp.handleAnalysis({ dirigido_a_mi: true, tema: 'precios', sugerencias: [s('We can do $10')] }, 1);
  assert.strictEqual(spoken.length, 0);
  cp.handleAnalysis({ dirigido_a_mi: true, tema: 'saludo', sugerencias: [s('Yes, by Friday')] }, 2);
  assert.strictEqual(spoken.length, 0);
  cp.handleAnalysis({ dirigido_a_mi: true, tema: 'saludo', sugerencias: [s('Hi everyone, nice to meet you.')] }, 3);
  assert.deepStrictEqual(spoken, ['Hi everyone, nice to meet you.']);
  cp.handleAnalysis({ dirigido_a_mi: true, tema: 'saludo', sugerencias: [s('Hello again.')] }, 4);
  assert.strictEqual(spoken.length, 1, 'espera entre respuestas automaticas');
  assert.strictEqual(skipped.length, 2);
});

test('Claude: arma bien la peticion (modelo, esfuerzo, respaldo y formato JSON)', async () => {
  const bodies = [];
  const fakeFetch = async (url, init) => {
    const body = JSON.parse(init.body);
    bodies.push({ url: String(url), body, headers: init.headers });
    const isJson = Boolean(body.output_config && body.output_config.format);
    const text = isJson
      ? JSON.stringify({ dirigido_a_mi: true, resumen_es: 'Te saludan', tema: 'saludo', sugerencias: [
          { es: 'Hola', en: 'Hi', tipo: 'respuesta', uses_only_known_info: true },
          { es: 'Un momento', en: 'One moment', tipo: 'pedir_tiempo', uses_only_known_info: true }] })
      : 'Hola a todos';
    return new Response(JSON.stringify({
      id: 'msg_1', type: 'message', role: 'assistant', model: body.model, stop_reason: 'end_turn', stop_sequence: null,
      content: [{ type: 'text', text }], usage: { input_tokens: 1000, output_tokens: 100 },
    }), { status: 200, headers: { 'content-type': 'application/json', 'request-id': 'req_1' } });
  };
  const cost = new CostMeter();
  const svc = new ClaudeService(fakeSettings(), cost);
  const Anthropic = require('@anthropic-ai/sdk');
  svc.client = new Anthropic({ apiKey: 'sk-test', fetch: fakeFetch, maxRetries: 0 });
  svc.clientKey = 'sk-test';

  assert.strictEqual(await svc.translateToSpanish('Hi everyone'), 'Hola a todos');
  const out = await svc.suggestReplies([{ speaker: 'ellos', en: 'Hi Tato, how are you?' }]);
  assert.strictEqual(out.tema, 'saludo');
  assert.strictEqual(out.sugerencias.length, 2);

  const b = bodies[1];
  assert.strictEqual(b.body.model, 'claude-opus-5-5');
  assert.strictEqual(b.body.output_config.effort, 'low');
  assert.strictEqual(b.body.output_config.format.type, 'json_schema');
  assert.strictEqual(b.body.fallbacks, 'default');
  assert.match(new Headers(b.headers).get('anthropic-beta'), /server-side-fallback-2026-07-01/);
  assert.ok(cost.summary().claude > 0);
});

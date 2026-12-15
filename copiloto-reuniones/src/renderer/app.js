// Logica de la ventana principal.
(() => {
'use strict';
const api = window.copiloto;
const { MeetingCapture, VoicePlayer, listDevices, ensureDeviceLabels } = window.CopilotAudio;
const $ = (id) => document.getElementById(id);

let settings = {};
let listening = false;
let avatarOn = false;
const player = new VoicePlayer();
const capture = new MeetingCapture((b64) => api.sendAudio(b64));

// ---------- Utilidades de interfaz ----------
function toast(msg, kind = 'error') {
  const el = $('toast');
  el.textContent = msg;
  el.className = `toast ${kind === 'info' ? 'info' : ''}`;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.add('hidden'), kind === 'info' ? 3500 : 7000);
}

function setPill(id, text, state) {
  const el = $(id);
  el.lastChild.textContent = text;
  el.classList.remove('on', 'warn', 'bad');
  if (state) el.classList.add(state);
}

function el(tag, attrs = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const c of children) if (c != null) n.append(c);
  return n;
}

// Pide confirmacion cuando algo toca fechas, dinero o decisiones.
function confirmRisky(reasons, quote) {
  return new Promise((resolve) => {
    $('confirm-text').textContent = `Esta frase toca ${reasons.join(', ')}. La app nunca lo dice sola: decides tú.`;
    $('confirm-quote').textContent = quote;
    $('confirm').classList.remove('hidden');
    const done = (v) => {
      $('confirm').classList.add('hidden');
      $('confirm-yes').onclick = null; $('confirm-no').onclick = null;
      resolve(v);
    };
    $('confirm-yes').onclick = () => done(true);
    $('confirm-no').onclick = () => done(false);
    $('confirm-no').focus();
  });
}

async function say(en, es, guard) {
  if (guard && !guard.ok) {
    const go = await confirmRisky(guard.reasons, en);
    if (!go) return;
  }
  await api.speak(en, es);
}

// ---------- Subtitulos ----------
const lineEls = new Map();
function addLine(line) {
  $('empty-captions').classList.add('hidden');
  const me = line.speaker === 'yo';
  const esEl = el('div', { class: me || line.es ? 'es' : 'es pending' }, me ? (line.es || line.en) : (line.es || 'Traduciendo…'));
  const li = el('li', { class: me ? 'me' : '' },
    el('div', { class: 'who' }, me ? `${settings.myName || 'Yo'} (dicho en inglés)` : 'Ellos'),
    esEl,
    el('div', { class: 'en' }, line.en));
  lineEls.set(line.id, esEl);
  $('lines').append(li);
  li.scrollIntoView({ block: 'end', behavior: 'smooth' });
}

api.on('transcript-partial', (t) => { $('partial').textContent = t; });
api.on('transcript-final', (line) => { $('partial').textContent = ''; addLine(line); });
api.on('translation', ({ id, es }) => {
  const e = lineEls.get(id);
  if (e) { e.textContent = es; e.className = 'es'; }
});

// ---------- Sugerencias ----------
const TIPO = { respuesta: 'Respuesta', pedir_tiempo: 'Pedir tiempo', aclarar: 'Aclarar' };
api.on('suggestions-loading', (on) => {
  if (on) $('sugg-summary').innerHTML = '<span class="loading">Pensando respuestas…</span>';
});
api.on('suggestions', (a) => {
  $('sugg-summary').textContent = a.resumen_es || (a.dirigido_a_mi ? 'Te están hablando a ti.' : 'No parece que te pregunten a ti.');
  const list = $('sugg-list');
  list.replaceChildren();
  for (const s of a.sugerencias || []) {
    const tags = el('div', {},
      el('span', { class: 'tag' }, TIPO[s.tipo] || s.tipo),
      s.guard && !s.guard.ok ? el('span', { class: 'tag warn' }, `Toca ${s.guard.reasons.join(', ')}`) : null,
      !s.uses_only_known_info ? el('span', { class: 'tag warn' }, 'Revisa: usa datos no confirmados') : null);
    list.append(el('div', { class: 'sugg' },
      el('div', {}, tags, el('div', { class: 'es' }, s.es)),
      el('div', { class: 'en' }, s.en),
      el('button', { class: 'primary', onclick: () => say(s.en, s.es, s.guard) }, 'Decir')));
  }
});
api.on('auto-spoke', (a) => toast(`Modo automático dijo: "${a.es}"`, 'info'));
api.on('auto-skipped', (why) => toast(`Modo automático no respondió: ${why}`, 'info'));
$('btn-suggest').onclick = () => api.suggestNow();

// ---------- Lo digo yo ----------
let lastGuard = null;
$('btn-translate').onclick = async () => {
  const es = $('say-es').value.trim();
  if (!es) return;
  $('btn-translate').disabled = true;
  $('btn-translate').textContent = 'Traduciendo…';
  try {
    const out = await api.toEnglish(es);
    lastGuard = out.guard;
    $('say-en').value = out.en;
    const warn = [out.aviso_es, !out.guard.ok ? `Toca ${out.guard.reasons.join(', ')}.` : ''].filter(Boolean).join(' ');
    $('say-warning').textContent = warn;
    $('say-warning').classList.toggle('hidden', !warn);
    $('say-preview').classList.remove('hidden');
    if ($('say-direct').checked) await sayPreview();
  } catch (e) {
    toast(e.message);
  } finally {
    $('btn-translate').disabled = false;
    $('btn-translate').textContent = 'Traducir';
  }
};
async function sayPreview() {
  const en = $('say-en').value.trim();
  if (!en) return;
  await say(en, $('say-es').value.trim(), lastGuard);
  $('say-es').value = '';
  $('say-preview').classList.add('hidden');
}
$('btn-say').onclick = sayPreview;
$('btn-say-cancel').onclick = () => $('say-preview').classList.add('hidden');
$('say-es').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('btn-translate').click();
});

// ---------- Frases rapidas ----------
document.querySelectorAll('.quick-btn').forEach((b) => {
  b.onclick = () => {
    if (b.id === 'btn-disclose') return say(settings.disclosurePhrase, 'Aviso: uso un asistente de IA.');
    return say(b.dataset.en, b.dataset.es);
  };
});

// ---------- Voz ----------
api.on('audio-chunk', ({ pcm, sampleRate }) => player.play(pcm, sampleRate));
api.on('audio-stop', () => player.stop());
api.on('speaking', (on) => $('btn-stop-voice').classList.toggle('hidden', !on));
$('btn-stop-voice').onclick = () => api.stopSpeaking();

async function configureVoice() {
  try {
    const r = await player.configure({ outputLabel: settings.outputDeviceLabel, monitor: settings.monitorOnSpeakers });
    if (r.routed) setPill('pill-voz', 'Voz: lista (VB-Cable)', 'on');
    else setPill('pill-voz', 'Voz: sin VB-Cable (sale por parlantes)', 'warn');
  } catch (e) {
    setPill('pill-voz', 'Voz: error', 'bad');
    toast(`No pude usar la salida de audio: ${e.message}`);
  }
}

// ---------- Escuchar ----------
let levelTimer = null;
$('btn-listen').onclick = async () => {
  if (!listening) {
    try {
      await api.startListening();
      await capture.start(settings.captureSource || 'system');
      listening = true;
      $('btn-listen').textContent = 'Dejar de escuchar';
      $('btn-listen').classList.replace('primary', 'danger');
      levelTimer = setInterval(() => { $('level-bar').style.width = `${Math.min(100, capture.level * 180)}%`; }, 120);
    } catch (e) {
      await api.stopListening();
      toast(`No pude empezar a escuchar: ${e.message}`);
    }
  } else {
    await capture.stop();
    await api.stopListening();
    listening = false;
    clearInterval(levelTimer);
    $('level-bar').style.width = '0';
    $('btn-listen').textContent = 'Empezar a escuchar';
    $('btn-listen').classList.replace('danger', 'primary');
  }
};
$('btn-demo').onclick = () => api.startDemo();

api.on('status', (s) => {
  if (s.oido) {
    const on = s.oido === 'escuchando' || s.oido === 'demo';
    setPill('pill-oido', `Oído: ${s.oido}`, on ? 'on' : null);
  }
  if (s.cara) setPill('pill-cara', `Cara: ${s.cara}`, s.cara === 'conectado' ? 'on' : null);
});
api.on('error', (m) => toast(m));
api.on('cost', (c) => { $('cost').textContent = `Sesión: US$${c.total.toFixed(2)}`; $('cost').title = costTitle(c); });
function costTitle(c) {
  return `Oído US$${c.oido.toFixed(3)} · Claude US$${c.claude.toFixed(3)} · Voz US$${c.voz.toFixed(3)} · Avatar US$${c.avatar.toFixed(3)} (aproximado)`;
}

// ---------- Modo automatico ----------
$('auto-mode').onchange = async (e) => {
  settings = await api.saveSettings({ autoMode: e.target.checked });
  toast(e.target.checked
    ? 'Modo automático activo: solo responderá en temas autorizados y nunca fechas, dinero ni decisiones.'
    : 'Modo automático apagado.', 'info');
};

// ---------- Avatar ----------
$('btn-avatar').onclick = async () => {
  if (!avatarOn) {
    if (!settings.liveAvatarApiKeySet) return toast('Primero pon la clave de LiveAvatar en Configuración.');
    $('btn-avatar').disabled = true;
    $('btn-avatar').textContent = 'Conectando avatar…';
    try {
      await api.startAvatar();
      avatarOn = true;
      $('btn-avatar').textContent = 'Apagar avatar';
      toast(settings.avatarSandbox ? 'Avatar en modo prueba gratis: se apaga solo en ~1 minuto.' : 'Avatar encendido.', 'info');
    } catch (e) {
      $('btn-avatar').textContent = 'Encender avatar';
      toast(`No pude encender el avatar: ${e.message}`);
    } finally {
      $('btn-avatar').disabled = false;
    }
  } else {
    await api.stopAvatar();
    avatarOn = false;
    $('btn-avatar').textContent = 'Encender avatar';
  }
};
api.on('avatar-leave', () => { avatarOn = false; $('btn-avatar').textContent = 'Encender avatar'; });

// ---------- Configuracion ----------
const form = $('settings-form');
async function fillDevices() {
  await ensureDeviceLabels();
  const { inputs, outputs } = await listDevices();
  const cap = $('capture-source');
  cap.replaceChildren(el('option', { value: 'system' }, 'Sonido de la computadora (recomendado)'));
  for (const d of inputs) cap.append(el('option', { value: d.deviceId }, `Entrada: ${d.label || 'sin nombre'}`));
  const out = $('output-device');
  out.replaceChildren();
  const labels = new Set(outputs.map((d) => d.label).filter(Boolean));
  if (settings.outputDeviceLabel) labels.add(settings.outputDeviceLabel);
  for (const l of labels) out.append(el('option', { value: l }, l));
}

async function openSettings() {
  await fillDevices();
  for (const elx of form.elements) {
    if (!elx.name) continue;
    const v = settings[elx.name];
    if (elx.type === 'checkbox') elx.checked = Boolean(v);
    else if (elx.type === 'password') { elx.value = ''; elx.placeholder = v ? `Guardada (${v})` : 'Pega aquí la clave'; }
    else if (elx.name === 'authorizedTopics') elx.value = (v || []).join('\n');
    else if (elx.tagName === 'SELECT') {
      if (![...elx.options].some((o) => o.value === v) && v) elx.append(el('option', { value: v }, v));
      elx.value = v;
    } else elx.value = v ?? '';
  }
  $('settings').classList.remove('hidden');
}
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const patch = {};
  for (const elx of form.elements) {
    if (!elx.name) continue;
    if (elx.type === 'checkbox') patch[elx.name] = elx.checked;
    else if (elx.type === 'password') { if (elx.value.trim()) patch[elx.name] = elx.value.trim(); }
    else if (elx.name === 'authorizedTopics') patch[elx.name] = elx.value.split('\n').map((x) => x.trim()).filter(Boolean);
    else patch[elx.name] = elx.value;
  }
  settings = await api.saveSettings(patch);
  $('settings').classList.add('hidden');
  await configureVoice();
  refreshBanner();
  toast('Configuración guardada.', 'info');
});
$('btn-settings').onclick = openSettings;
$('settings-close').onclick = () => $('settings').classList.add('hidden');
$('setup-banner-open').onclick = openSettings;
document.querySelectorAll('a.ext').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); api.openExternal(a.dataset.url); }));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { $('settings').classList.add('hidden'); }
});

function refreshBanner() {
  const missing = [];
  if (!settings.anthropicApiKeySet) missing.push('la clave de Claude');
  if (!settings.elevenLabsApiKeySet) missing.push('la clave de ElevenLabs');
  $('setup-banner-text').textContent = missing.length
    ? `Pon ${missing.join(' y ')} para usarla en una reunión real. Mientras tanto puedes usar “Probar demo”.`
    : '';
  $('setup-banner').classList.toggle('hidden', !missing.length);
}

// ---------- Inicio ----------
(async function init() {
  settings = await api.getSettings();
  $('auto-mode').checked = Boolean(settings.autoMode);
  refreshBanner();
  await ensureDeviceLabels();
  await configureVoice();
  if (new URLSearchParams(location.search).get('demo') === '1') api.startDemo();
})();
})();

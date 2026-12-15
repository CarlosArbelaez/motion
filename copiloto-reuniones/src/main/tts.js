'use strict';
// "La voz": convierte texto en ingles a audio con ElevenLabs, en streaming.
// Pedimos PCM 16 bits a 24 kHz porque es el formato que tambien acepta el avatar de LiveAvatar.

const SAMPLE_RATE = 24000;

async function* streamSpeech({ apiKey, voiceId, modelId, text, fetchImpl = fetch }) {
  if (!apiKey) throw new Error('Falta la clave de ElevenLabs (Configuración > Claves).');
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/stream?output_format=pcm_${SAMPLE_RATE}`;
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json', Accept: 'audio/pcm' },
    body: JSON.stringify({ text, model_id: modelId, voice_settings: { stability: 0.5, similarity_boost: 0.8 } }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`ElevenLabs respondio ${res.status}: ${detail.slice(0, 200)}`);
  }
  // Se entregan trozos con un numero par de bytes (cada muestra ocupa 2 bytes).
  let leftover = Buffer.alloc(0);
  for await (const chunk of res.body) {
    let buf = Buffer.concat([leftover, Buffer.from(chunk)]);
    const even = buf.length - (buf.length % 2);
    leftover = buf.subarray(even);
    buf = buf.subarray(0, even);
    if (buf.length) yield buf;
  }
}

// Agrupa el audio en trozos de ~1 segundo (lo que recomienda LiveAvatar).
function* rechunk(buffers, bytesPerChunk = SAMPLE_RATE * 2) {
  let acc = Buffer.alloc(0);
  for (const b of buffers) {
    acc = Buffer.concat([acc, b]);
    while (acc.length >= bytesPerChunk) {
      yield acc.subarray(0, bytesPerChunk);
      acc = acc.subarray(bytesPerChunk);
    }
  }
  if (acc.length) yield acc;
}

module.exports = { streamSpeech, rechunk, SAMPLE_RATE };

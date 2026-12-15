// Convierte el audio capturado (float) a PCM 16 bits y lo manda en bloques de 100 ms.
class Pcm16Writer extends AudioWorkletProcessor {
  constructor() {
    super();
    this.size = Math.round(sampleRate / 10);
    this.buf = new Int16Array(this.size);
    this.pos = 0;
  }
  process(inputs) {
    const input = inputs[0];
    if (!input || !input.length) return true;
    const chans = input.length;
    const len = input[0].length;
    for (let i = 0; i < len; i++) {
      let v = 0;
      for (let c = 0; c < chans; c++) v += input[c][i];
      v /= chans;
      v = Math.max(-1, Math.min(1, v));
      this.buf[this.pos++] = v < 0 ? v * 0x8000 : v * 0x7fff;
      if (this.pos === this.size) {
        this.port.postMessage(this.buf.buffer.slice(0));
        this.pos = 0;
      }
    }
    return true;
  }
}
registerProcessor('pcm16-writer', Pcm16Writer);

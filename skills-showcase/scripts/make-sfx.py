"""Synthesizes the local sound effects in public/sfx (no network needed)."""
import math, random, struct, wave, os

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "sfx")
os.makedirs(OUT, exist_ok=True)

def write(name, samples):
    with wave.open(os.path.join(OUT, name), "w") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 32000)) for s in samples))

random.seed(7)
# Whoosh: band-passed noise whose cutoff sweeps up, with a bell-shaped envelope.
n = int(SR * 0.7); out = []; lp = 0.0; hp = 0.0; prev = 0.0
for i in range(n):
    t = i / n
    cutoff = 0.02 + 0.25 * t
    x = random.uniform(-1, 1)
    lp += cutoff * (x - lp)
    hp = 0.97 * (hp + lp - prev); prev = lp
    out.append(hp * math.sin(math.pi * t) ** 2 * 2.2)
write("whoosh.wav", out)

# Ding: two partials with exponential decay.
n = int(SR * 1.4)
write("ding.wav", [0.45 * math.exp(-4 * i / SR) * (math.sin(2 * math.pi * 1318 * i / SR) + 0.5 * math.sin(2 * math.pi * 1976 * i / SR)) for i in range(n)])


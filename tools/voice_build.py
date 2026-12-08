#!/usr/bin/env python3
"""Turns tools/voice_corpus.json into assets/voice/<key>.mp3 with Piper neural voices, one cast member per speaker.
Usage: voice_build.py <dir holding vits-piper-* model folders> [worker] [workers]
Skips lines already built, so it can be re-run after the script changes. Writes assets/voice/index.json at the end."""
import json, os, re, sys, subprocess, wave, tempfile
from piper import PiperVoice, SynthesisConfig
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'assets', 'voice'); os.makedirs(OUT, exist_ok=True)
MODELS, worker, workers = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 0, int(sys.argv[3]) if len(sys.argv) > 3 else 1
ECHO = 'aecho=0.8:0.6:70:0.28'
# speaker -> (voice model, slowness, pitch, extra filter). Pitch below 1 is deeper. One actor can play several parts at different pitches.
CAST = {
  'narrator': ('en_GB-alan-medium', 1.0, 1.0, None), 'rowan': ('en_US-ryan-medium', 1.0, 1.0, None), 'elowen': ('en_GB-jenny_dioco-medium', 1.0, 1.03, None),
  'varrick': ('en_GB-northern_english_male-medium', 1.1, 0.88, None), 'bram': ('en_US-joe-medium', 1.06, 0.94, None), 'hester': ('en_GB-alba-medium', 1.05, 0.96, None),
  'marla': ('en_US-amy-medium', 1.0, 0.97, None), 'bertha': ('en_US-kristin-medium', 1.0, 0.92, None), 'nell': ('en_GB-cori-medium', 0.97, 0.94, None),
  'oracle': ('en_GB-alba-medium', 1.18, 0.9, ECHO), 'pim': ('en_US-john-medium', 0.92, 1.08, None), 'fennick': ('en_US-bryce-medium', 1.0, 1.0, None),
  'orla': ('en_US-hfc_female-medium', 0.98, 0.93, None), 'briar': ('en_US-norman-medium', 1.0, 0.97, None), 'beast': ('en_US-norman-medium', 1.12, 0.8, None),
  'wren': ('en_US-hfc_female-medium', 1.0, 1.06, None), 'redqueen': ('en_GB-cori-medium', 0.95, 0.99, None), 'whitequeen': ('en_GB-jenny_dioco-medium', 1.12, 0.98, None),
  'tideking': ('en_GB-northern_english_male-medium', 1.22, 0.74, ECHO), 'nerissa': ('en_GB-jenny_dioco-medium', 1.06, 1.07, 'aecho=0.8:0.5:40:0.2'),
  'tollman': ('en_US-norman-medium', 1.25, 0.82, ECHO), 'bookworm': ('en_US-john-medium', 1.05, 1.16, None), 'busybee': ('en_US-bryce-medium', 0.85, 1.26, None),
  'wetblanket': ('en_US-joe-medium', 1.28, 0.9, None), 'earlybird': ('en_US-amy-medium', 0.86, 1.24, None), 'pawn': ('en_US-john-medium', 0.96, 0.98, None),
  'guard': ('en_US-joe-medium', 0.95, 1.0, None), 'granite': ('en_US-norman-medium', 1.18, 0.72, ECHO), 'basalt': ('en_GB-northern_english_male-medium', 1.18, 0.7, ECHO),
  'weft': ('en_US-kristin-medium', 1.1, 1.1, None), 'goggle': ('en_US-bryce-medium', 0.85, 1.4, None), 'lugs': ('en_US-john-medium', 0.85, 1.36, None),
  'snoot': ('en_US-joe-medium', 0.85, 1.42, None), 'lick': ('en_US-ryan-medium', 0.85, 1.45, None), 'grabby': ('en_US-norman-medium', 0.85, 1.38, None),
  'anvil': ('en_US-norman-medium', 1.2, 0.8, 'tremolo=f=38:d=0.55'), 'maren': ('en_US-kristin-medium', 1.05, 1.0, None), 'finn': ('en_US-amy-medium', 0.95, 1.22, None),
  'fishmonger': ('en_GB-alba-medium', 0.95, 1.0, None), 'pedlar': ('en_US-bryce-medium', 1.08, 0.93, None), 'tobble': ('en_GB-alan-medium', 1.1, 1.12, None), 'king': ('en_US-norman-medium', 1.15, 0.9, None)
}
def clean(t):
    t = t.replace('\n', ' ').replace('“', '"').replace('”', '"')
    return re.sub(r"\b[A-Z]{2,}\b", lambda m: m.group(0).capitalize() if m.start() == 0 else m.group(0).lower(), t)   # SHOUTED words are read as words, not spelled out
lines = json.load(open(os.path.join(HERE, 'voice_corpus.json')))
todo = [l for i, l in enumerate(lines) if i % workers == worker and not os.path.exists(os.path.join(OUT, l['k'] + '.mp3'))]
todo.sort(key=lambda l: CAST.get(l['who'], CAST['narrator'])[0]); loaded = {}
for n, l in enumerate(todo):
    model, slow, pitch, fx = CAST.get(l['who'], CAST['narrator'])
    if model not in loaded:
        loaded.clear(); d = os.path.join(MODELS, 'vits-piper-' + model); loaded[model] = PiperVoice.load(os.path.join(d, model + '.onnx'), config_path=os.path.join(d, model + '.onnx.json'))
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f: tmp = f.name
    with wave.open(tmp, 'wb') as w: loaded[model].synthesize_wav(clean(l['text']), w, syn_config=SynthesisConfig(length_scale=slow, sentence_silence=0.18))
    rate = wave.open(tmp).getframerate()
    af = [f'asetrate={int(rate * pitch)}', f'aresample={rate}', f'atempo={1 / pitch:.4f}'] if pitch != 1.0 else []
    if fx: af.append(fx)
    af.append('loudnorm=I=-18:TP=-2')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', ','.join(af), '-ac', '1', '-ar', '22050', '-b:a', '24k', os.path.join(OUT, l['k'] + '.tmp.mp3')], check=True)
    os.replace(os.path.join(OUT, l['k'] + '.tmp.mp3'), os.path.join(OUT, l['k'] + '.mp3')); os.unlink(tmp)
    if n % 50 == 0: print(f'worker {worker}: {n}/{len(todo)}', flush=True)
have = sorted(f[:-4] for f in os.listdir(OUT) if f.endswith('.mp3') and not f.endswith('.tmp.mp3'))
if worker == 0: json.dump(have, open(os.path.join(OUT, 'index.json'), 'w'))
print(f'worker {worker} done; {len(have)} files present', flush=True)

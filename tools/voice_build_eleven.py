#!/usr/bin/env python3
"""Re-voices tools/voice_corpus.json with ElevenLabs into assets/voice/<key>.mp3 (same names, so the engine needs no change).
Usage: ELEVEN_API_KEY=... python3 tools/voice_build_eleven.py [narrator]
Voices the characters; add 'narrator' to do the narrator too (~218k characters, a lot of credits). Lines already in tools/voice_eleven.json are skipped, so it resumes after a stop.
When the account runs out of credits it stops cleanly; lines not yet re-voiced keep their old Piper clip."""
import json, os, re, sys, subprocess, tempfile, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'assets', 'voice'); DONE = os.path.join(HERE, 'voice_eleven.json')
KEY = os.environ['ELEVEN_API_KEY']; MODEL = 'eleven_multilingual_v2'
ECHO = 'aecho=0.8:0.6:70:0.28'
V = dict(george='JBFqnCBsd6RMkjVDRZzb', will='bIHbv24MWmeRgasZH58o', lily='pFZP5JQG7iQjIQuC4Bku', callum='N2lVS1w4EtoT3dr4eOWO', harry='SOYHLrjzK2X1ezoPC6cr',
         sarah='EXAVITQu4vr4xnSDxMaL', chris='iP95p4xoKVk53GoZ742B', roger='CwhRBWXzGAHq8TQ4Fs17', laura='FGY2WhTYpPnrIDTdsKH5', liam='TX3LPaxmHKxFdv7VOQHJ',
         alice='Xb7hH8MSUJpSbSDYk0k2', matilda='XrExE9yKIg1WjnnlVkGX', bella='hpp4J3VqNfWAUOO0d1Us', bill='pqHfZKP75CvOlQylNhV4', adam='pNInz6obpgDQGcFmaJgB',
         eric='cjVigY5qzO86Huf0OWal', jessica='cgSgspJ2msm6clMCkdW9', river='SAz9YHcvj6GT2YYXdXww', daniel='onwK4e9ZLuTAKqWW03F9', brian='nPczCjzI2devNBz1zQrb',
         charlie='IKne3meq5aSn9XLyUdCD')
# speaker -> (voice, pitch, extra ffmpeg filter). Pitch below 1 is deeper; used only to make creatures and giants sound unlike the shared actor.
CAST = {
  'narrator': ('george', 1, None), 'rowan': ('will', 1, None), 'elowen': ('lily', 1, None), 'varrick': ('callum', 1, None), 'guard': ('harry', 1, None),
  'wren': ('sarah', 1, None), 'pedlar': ('chris', 1, None), 'bram': ('roger', 1, None), 'marla': ('laura', 1, None), 'fennick': ('liam', 1, None),
  'oracle': ('alice', 0.94, ECHO), 'weft': ('matilda', 1.08, None), 'nell': ('bella', 0.96, None), 'pim': ('will', 1.12, None), 'fishmonger': ('bill', 1.05, None),
  'anvil': ('adam', 0.85, 'tremolo=f=38:d=0.55'), 'redqueen': ('alice', 1, None), 'whitequeen': ('matilda', 0.98, None), 'pawn': ('eric', 1, None),
  'earlybird': ('laura', 1.15, None), 'wetblanket': ('river', 0.92, None), 'busybee': ('jessica', 1.2, None), 'bookworm': ('daniel', 1.12, None),
  'beast': ('brian', 0.84, None), 'briar': ('chris', 0.96, None), 'hester': ('matilda', 0.94, None), 'granite': ('brian', 0.75, ECHO), 'basalt': ('adam', 0.75, ECHO),
  'tollman': ('bill', 0.82, ECHO), 'tideking': ('brian', 0.78, ECHO), 'maren': ('sarah', 0.97, None), 'goggle': ('charlie', 1.3, None), 'lugs': ('callum', 1.3, None),
  'snoot': ('harry', 1.32, None), 'lick': ('liam', 1.35, None), 'grabby': ('roger', 1.3, None), 'nerissa': ('lily', 1.05, 'aecho=0.8:0.5:40:0.2'),
  'finn': ('jessica', 1.08, None), 'bertha': ('bella', 0.92, None), 'tobble': ('charlie', 1.05, None), 'orla': ('sarah', 0.94, None), 'king': ('bill', 1, None),
}
class OutOfCredits(Exception): pass
def clean(t):
    t = t.replace('\n', ' ').replace('“', '"').replace('”', '"')
    return re.sub(r"\b[A-Z]{2,}\b", lambda m: m.group(0).capitalize() if m.start() == 0 else m.group(0).lower(), t)   # SHOUTED words are read as words, not spelled out
def tts(voice, text):
    body = json.dumps({'text': text, 'model_id': MODEL, 'voice_settings': {'stability': 0.45, 'similarity_boost': 0.8, 'style': 0.25}}).encode()
    for attempt in range(6):
        req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{V[voice]}?output_format=mp3_44100_128', body, {'xi-api-key': KEY, 'content-type': 'application/json'})
        try: return urllib.request.urlopen(req, timeout=120).read()
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf8', 'replace')
            if 'quota_exceeded' in msg or 'credits' in msg.lower(): raise OutOfCredits(msg)
            if e.code in (429, 500, 502, 503) and attempt < 5: time.sleep(2 ** attempt); continue
            raise RuntimeError(f'{e.code} {msg}')
def build(l):
    voice, pitch, fx = CAST.get(l['who'], CAST['narrator'])
    with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as f: f.write(tts(voice, clean(l['text']))); src = f.name
    af = [f'asetrate={int(44100 * pitch)}', 'aresample=44100', f'atempo={1 / pitch:.4f}'] if pitch != 1 else []
    if fx: af.append(fx)
    af.append('loudnorm=I=-18:TP=-2')
    tmp = os.path.join(OUT, l['k'] + '.tmp.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-af', ','.join(af), '-ac', '1', '-ar', '22050', '-b:a', '32k', tmp], check=True)
    os.replace(tmp, os.path.join(OUT, l['k'] + '.mp3')); os.unlink(src)
    return l['k']
assert set(CAST) >= {l['who'] for l in json.load(open(os.path.join(HERE, 'voice_corpus.json')))}, 'a speaker has no ElevenLabs voice in CAST'
lines = json.load(open(os.path.join(HERE, 'voice_corpus.json')))
done = set(json.load(open(DONE))) if os.path.exists(DONE) else set()
todo = [l for l in lines if l['k'] not in done and (l['who'] != 'narrator' or sys.argv[1:] == ['narrator'])]   # narrator is ~218k characters, so only on request
todo.sort(key=lambda l: l['who'] == 'narrator')   # characters first; narrator keeps walkthrough order
print(f'{len(todo)} lines, {sum(len(l["text"]) for l in todo)} characters to voice', flush=True)
stopped = None
with ThreadPoolExecutor(2) as pool:   # 2 at once fits every ElevenLabs plan's concurrency limit
    futs = [pool.submit(build, l) for l in todo]
    for n, f in enumerate(futs):
        try: done.add(f.result())
        except OutOfCredits as e:
            stopped = e; [x.cancel() for x in futs]
        except Exception as e: print('skip:', e, flush=True)
        if n % 25 == 0 or stopped:
            json.dump(sorted(done), open(DONE, 'w'))
            print(f'{len(done)}/{len(lines)} voiced', flush=True)
        if stopped: break
done |= {f.result() for f in futs if f.done() and not f.cancelled() and f.exception() is None}
json.dump(sorted(done), open(DONE, 'w'))
have = sorted(f[:-4] for f in os.listdir(OUT) if f.endswith('.mp3') and not f.endswith('.tmp.mp3'))
json.dump(have, open(os.path.join(OUT, 'index.json'), 'w'))
print(f'done: {len(done)}/{len(lines)} lines on ElevenLabs' + (f' — stopped, out of credits: {stopped}' if stopped else ''), flush=True)

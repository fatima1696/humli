#!/usr/bin/env python3
"""
Procedural copyright-safe WAV SFX & dark psychological documentary ambient pad (numpy + wave).
Synthesizes WAV stems into audio/sfx/ and writes word-aligned sfx_manifest.json for FFmpeg adelay + amix:
  - audio/voiceover.mp3:  0 dB
  - SFX stems:          -15 dB
  - ambient_pad.wav:    -26 dB
"""
import json
import subprocess
import wave
from pathlib import Path
import numpy as np

SR = 44100


def save_wav(path: Path, samples: np.ndarray):
    path.parent.mkdir(parents=True, exist_ok=True)
    peak = float(np.max(np.abs(samples)))
    if peak > 0.98:
        samples = samples * (0.95 / peak)
    pcm = np.clip(samples * 32767.0, -32768, 32767).astype(np.int16)
    stereo = np.column_stack([pcm, pcm]).ravel()
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(stereo.tobytes())


def pink_noise(n: int, rng: np.random.Generator) -> np.ndarray:
    white = rng.standard_normal(n)
    spec = np.fft.rfft(white)
    freqs = np.fft.rfftfreq(n, d=1.0 / SR)
    shaped = np.fft.irfft(spec / np.sqrt(np.maximum(freqs, 20.0)), n=n)
    return shaped / (np.max(np.abs(shaped)) + 1e-8)


def bandpass_sweep(noise: np.ndarray, f_start: float, f_end: float, width: float = 450.0) -> np.ndarray:
    hop = 512
    win_len = 1024
    window = np.hanning(win_len)
    out = np.zeros_like(noise)
    freqs = np.fft.rfftfreq(win_len, d=1.0 / SR)
    n_frames = max(1, (len(noise) - win_len) // hop)
    for i in range(n_frames):
        idx = i * hop
        u = i / max(1, n_frames - 1)
        fc = f_start * ((f_end / f_start) ** u)
        chunk = noise[idx : idx + win_len] * window
        spec = np.fft.rfft(chunk)
        mask = np.exp(-0.5 * ((freqs - fc) / width) ** 2)
        out[idx : idx + win_len] += np.fft.irfft(spec * mask, n=win_len) * window
    return out / (np.max(np.abs(out)) + 1e-8)


def make_whoosh_in(rng: np.random.Generator) -> np.ndarray:
    dur = 0.42
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    swept = bandpass_sweep(pink_noise(len(t), rng), 200.0, 1400.0, 480.0)
    env = np.sin(np.pi * (t / dur) ** 0.75) ** 1.6
    sub = 0.26 * np.sin(2 * np.pi * (80 + 85 * (t / dur) ** 2) * t) * env
    return (0.8 * swept * env + sub) * 0.85


def make_whip_pan(rng: np.random.Generator) -> np.ndarray:
    dur = 0.25
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    swept = bandpass_sweep(pink_noise(len(t), rng), 380.0, 2500.0, 760.0)
    env = np.sin(np.pi * (t / dur) ** 0.65) ** 2.0
    return swept * env * 0.9


def make_pop_ui() -> np.ndarray:
    dur = 0.16
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = 500.0 + 250.0 * (1.0 - np.exp(-t * 36.0))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t * 26.0) * (1.0 - np.exp(-t * 280.0))
    return (0.78 * np.sin(phase) + 0.22 * np.sin(2.0 * phase) * np.exp(-t * 45.0)) * env * 0.85


def make_gavel_strike(rng: np.random.Generator) -> np.ndarray:
    dur = 0.65
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    sig = np.zeros_like(t)
    for hit, amp in [(0.01, 0.95), (0.24, 0.78)]:
        tt = np.maximum(0.0, t - hit)
        act = (t >= hit).astype(np.float64)
        # Sharp hardwood transient + resonant wood body (285 Hz & 540 Hz)
        wood = (
            0.6 * np.sin(2 * np.pi * 285.0 * tt) * np.exp(-tt * 28.0)
            + 0.35 * np.sin(2 * np.pi * 540.0 * tt) * np.exp(-tt * 42.0)
            + 0.45 * rng.standard_normal(len(t)) * np.exp(-tt * 140.0)
        )
        sig += act * amp * wood * (1.0 - np.exp(-tt * 500.0))
    return sig * 0.9


def make_glass_crack(rng: np.random.Generator) -> np.ndarray:
    dur = 0.48
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    white = rng.standard_normal(len(t))
    spec = np.fft.rfft(white)
    freqs = np.fft.rfftfreq(len(t), d=1.0 / SR)
    mask = np.exp(-0.5 * ((freqs - 3400.0) / 1400.0) ** 2)
    crisp = np.fft.irfft(spec * mask, n=len(t))
    crisp /= np.max(np.abs(crisp)) + 1e-8
    bursts = np.zeros_like(t)
    for onset, g in [(0.01, 1.0), (0.06, 0.72), (0.13, 0.55)]:
        tt = np.maximum(0.0, t - onset)
        act = (t >= onset).astype(np.float64)
        bursts += act * g * np.exp(-tt * 48.0)
    thud = 0.45 * np.sin(2 * np.pi * 92.0 * np.exp(-t * 8.0) * t) * np.exp(-t * 14.0)
    return (crisp * bursts * 0.8 + thud) * 0.88


def make_stamp_thud(rng: np.random.Generator) -> np.ndarray:
    dur = 0.38
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = 135.0 * np.exp(-t * 18.0) + 48.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    body = np.sin(phase) * np.exp(-t * 16.0)
    slap = bandpass_sweep(pink_noise(len(t), rng), 900.0, 420.0, 500.0) * np.exp(-t * 45.0)
    return (0.72 * body + 0.45 * slap) * 0.92


def make_clock_tick_two() -> np.ndarray:
    dur = 1.25
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    sig = np.zeros_like(t)
    for onset, f0 in [(0.05, 880.0), (0.68, 740.0)]:
        tt = np.maximum(0.0, t - onset)
        act = (t >= onset).astype(np.float64)
        tick = (
            0.7 * np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * 75.0)
            + 0.3 * np.sin(2 * np.pi * (f0 * 1.52) * tt) * np.exp(-tt * 110.0)
        )
        sig += act * tick * (1.0 - np.exp(-tt * 600.0))
    return sig * 0.9


def make_spotlight_click(rng: np.random.Generator) -> np.ndarray:
    dur = 0.28
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    click = rng.standard_normal(len(t)) * np.exp(-t * 190.0)
    relay = 0.55 * np.sin(2 * np.pi * 195.0 * t) * np.exp(-t * 32.0)
    return (0.7 * click + relay) * 0.85


def make_calm_chime() -> np.ndarray:
    dur = 0.95
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    # Grounded warm Cmaj9 / Abmaj7 resolve shimmer
    notes = [261.63, 329.63, 392.00, 493.88, 587.33]
    sig = np.zeros_like(t)
    for idx, f in enumerate(notes):
        onset = idx * 0.04
        tt = np.maximum(0.0, t - onset)
        act = (t >= onset).astype(np.float64)
        env = act * (1.0 - np.exp(-tt * 80.0)) * np.exp(-tt * (3.4 + idx * 0.4))
        sig += (0.78 * np.sin(2 * np.pi * f * tt) + 0.22 * np.sin(2 * np.pi * f * 2 * tt)) * env
    return (sig / len(notes)) * 1.45


def make_ambient_pad(duration: float) -> np.ndarray:
    n = int(SR * (duration + 0.5))
    t = np.linspace(0, duration + 0.5, n, endpoint=False)
    # Atmospheric psychological documentary pad: Cm9 -> Abmaj9
    chord_a = [130.81, 196.00, 233.08, 293.66, 311.13]  # C3, G3, Bb3, D4, Eb4
    chord_b = [103.83, 155.56, 196.00, 233.08, 261.63]  # Ab2, Eb3, G3, Bb3, C4
    blend = 0.5 - 0.5 * np.cos(2 * np.pi * t / 13.0)

    pad = np.zeros_like(t)
    for i, (fa, fb) in enumerate(zip(chord_a, chord_b)):
        detune = 1.0 + (i - 2) * 0.0011
        sa = np.sin(2 * np.pi * fa * detune * t) + 0.2 * np.sin(2 * np.pi * fa * 2 * t)
        sb = np.sin(2 * np.pi * fb * detune * t) + 0.2 * np.sin(2 * np.pi * fb * 2 * t)
        lfo = 0.84 + 0.16 * np.sin(2 * np.pi * (0.08 + i * 0.025) * t + i)
        pad += ((1.0 - blend) * sa + blend * sb) * lfo

    pad /= np.max(np.abs(pad)) + 1e-8
    fade_in = np.minimum(1.0, t / 1.0)
    fade_out = np.minimum(1.0, np.maximum(0.0, (duration - t) / 1.5))
    return pad * fade_in * fade_out * 0.75


def find_word_time(words: list[dict], target_seq: list[str], after: float = 0.0, default: float = 0.0) -> float:
    cleaned = [
        (w["word"].lower().strip(".,!?;:\"'—-()"), float(w["start"]))
        for w in words
    ]
    m = len(target_seq)
    for i in range(len(cleaned) - m + 1):
        if cleaned[i][1] < after:
            continue
        if all(cleaned[i + k][0] == target_seq[k].lower() for k in range(m)):
            return round(cleaned[i][1], 3)
    return default


def main():
    root = Path(__file__).resolve().parent.parent
    sfx_dir = root / "audio" / "sfx"
    sfx_dir.mkdir(parents=True, exist_ok=True)
    cap_path = root / "captions.json"
    vo_path = root / "audio" / "voiceover.mp3"

    if cap_path.exists():
        cap = json.loads(cap_path.read_text(encoding="utf-8"))
        duration = float(cap["duration"])
        all_words = [w for seg in cap.get("segments", []) for w in seg.get("words", [])]
    else:
        out = subprocess.check_output(
            [
                "ffprobe", "-v", "error",
                "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1",
                str(vo_path),
            ],
            text=True,
        ).strip()
        duration = float(out)
        all_words = []

    rng = np.random.default_rng(77)
    stems = {
        "whoosh_in.wav": make_whoosh_in(rng),
        "whip_pan.wav": make_whip_pan(rng),
        "pop_ui.wav": make_pop_ui(),
        "gavel_strike.wav": make_gavel_strike(rng),
        "glass_crack.wav": make_glass_crack(rng),
        "stamp_thud.wav": make_stamp_thud(rng),
        "clock_tick_two.wav": make_clock_tick_two(),
        "spotlight_click.wav": make_spotlight_click(rng),
        "calm_chime.wav": make_calm_chime(),
        "ambient_pad.wav": make_ambient_pad(duration),
    }

    for fname, samples in stems.items():
        save_wav(sfx_dir / fname, samples)
        print(f"[sfx] Synthesized {sfx_dir / fname}")

    t_ask = find_word_time(all_words, ["ask", "one"], 1.5, 3.8)
    t_second = find_word_time(all_words, ["because", "the"], t_ask, 6.0)
    t_not_true = find_word_time(all_words, ["not", "true"], t_second, 7.8)
    t_game = find_word_time(all_words, ["accepted", "the"], t_not_true, 9.4)
    t_judge = find_word_time(all_words, ["judge"], t_game, 11.4)
    t_angry = find_word_time(all_words, ["if", "you", "get", "angry"], t_judge, 16.0)
    t_joke = find_word_time(all_words, ["take", "a", "joke"], t_angry, 18.2)
    t_laugh = find_word_time(all_words, ["if", "you", "laugh"], t_angry + 1.5, 19.8)
    t_allowed = find_word_time(all_words, ["allowed"], t_laugh, 22.4)
    t_neither = find_word_time(all_words, ["so", "you"], t_allowed, 23.6)
    t_wait = find_word_time(all_words, ["two", "seconds"], t_neither, 25.8)
    t_what = find_word_time(all_words, ["what", "did"], t_wait, 31.8)
    t_options = find_word_time(all_words, ["two", "options"], t_what, 35.8)
    t_admit = find_word_time(all_words, ["admit"], t_options, 37.5)
    t_claim = find_word_time(all_words, ["claim"], t_admit, 40.2)
    t_insulted = find_word_time(all_words, ["insulted"], t_claim, 44.5)
    t_argued = find_word_time(all_words, ["argued"], t_insulted, 46.2)
    t_dignified = find_word_time(all_words, ["dignified"], t_argued, 50.0)

    cues = [
        {"file": "whoosh_in.wav", "time": 0.10},
        {"file": "pop_ui.wav", "time": t_ask + 0.15},
        {"file": "whip_pan.wav", "time": max(0.2, t_second - 0.10)},
        {"file": "pop_ui.wav", "time": t_not_true - 0.15},
        {"file": "whoosh_in.wav", "time": t_game},
        {"file": "whip_pan.wav", "time": max(0.2, t_judge - 0.35)},
        {"file": "gavel_strike.wav", "time": t_judge + 0.05},
        {"file": "whip_pan.wav", "time": max(0.2, t_angry - 0.10)},
        {"file": "glass_crack.wav", "time": t_joke - 0.10},
        {"file": "whip_pan.wav", "time": max(0.2, t_laugh - 0.10)},
        {"file": "stamp_thud.wav", "time": t_allowed - 0.08},
        {"file": "spotlight_click.wav", "time": t_neither},
        {"file": "clock_tick_two.wav", "time": t_wait + 0.35},
        {"file": "calm_chime.wav", "time": t_what},
        {"file": "spotlight_click.wav", "time": t_options},
        {"file": "pop_ui.wav", "time": t_admit},
        {"file": "pop_ui.wav", "time": t_claim},
        {"file": "pop_ui.wav", "time": t_insulted},
        {"file": "pop_ui.wav", "time": t_argued},
        {"file": "calm_chime.wav", "time": t_dignified},
    ]

    manifest = {
        "duration": duration,
        "anchors": {
            "ask": t_ask,
            "second": t_second,
            "not_true": t_not_true,
            "game": t_game,
            "judge": t_judge,
            "angry": t_angry,
            "joke": t_joke,
            "laugh": t_laugh,
            "allowed": t_allowed,
            "neither": t_neither,
            "wait": t_wait,
            "what": t_what,
            "options": t_options,
            "admit": t_admit,
            "claim": t_claim,
            "insulted": t_insulted,
            "argued": t_argued,
            "dignified": t_dignified,
        },
        "cues": cues,
    }
    (sfx_dir / "sfx_manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"[sfx] Wrote {len(cues)} psychological beat cues -> {sfx_dir / 'sfx_manifest.json'}")


if __name__ == "__main__":
    main()

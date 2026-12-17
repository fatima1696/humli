#!/usr/bin/env python3
"""
Synthesizes audio/voiceover.mp3 (~54s) from the script using Kokoro v1.0 ONNX
in a calm, grounded, authoritative low-mid male voice (am_michael + am_onyx blend)
with deliberate psychological pauses (including the 2-second wait beat).
"""
import os
import subprocess
import wave
from pathlib import Path
import numpy as np
from kokoro_onnx import Kokoro

KOKORO_DIR = Path(os.environ.get("KOKORO_DIR", r"C:\Users\user\.faceless-shorts\kokoro"))
MODEL_PATH = KOKORO_DIR / "kokoro-v1.0.onnx"
VOICES_PATH = KOKORO_DIR / "voices-v1.0.bin"

SCRIPT_BLOCKS = [
    ("When someone humiliates you in public, don't defend yourself.", 1.01, 0.36),
    ("Ask one question.", 0.96, 0.46),
    ("Because the second you say, That's not true, you've accepted the game.", 1.02, 0.38),
    ("He's the judge now. You're the defendant. And the room is the jury.", 1.00, 0.45),
    ("If you get angry, he says you can't take a joke.", 1.03, 0.38),
    ("If you laugh along, you just told everyone it's allowed.", 1.01, 0.52),
    ("So you do neither.", 0.94, 0.48),
    ("You wait two seconds.", 0.95, 1.35),
    ("You look right at him. And in the calmest voice you have, you say:", 0.98, 0.45),
    ("What did you want to happen when you said that?", 0.92, 0.62),
    ("Now he has two options.", 0.99, 0.36),
    ("Admit he wanted to embarrass you. Or claim he meant nothing by it, and take it back in front of everyone.", 1.02, 0.46),
    ("You haven't insulted him. You haven't argued. You just made him explain himself.", 1.00, 0.48),
    ("And there is no dignified way to explain cruelty.", 0.93, 0.55),
]


def trim_silence(samples: np.ndarray, threshold: float = 0.004, pad_samples: int = 720) -> np.ndarray:
    idx = np.where(np.abs(samples) > threshold)[0]
    if len(idx) == 0:
        return samples
    start = max(0, int(idx[0]) - pad_samples)
    end = min(len(samples), int(idx[-1]) + pad_samples)
    return samples[start:end]


def main():
    root = Path(__file__).resolve().parent.parent
    out_mp3 = root / "audio" / "voiceover.mp3"
    out_mp3.parent.mkdir(parents=True, exist_ok=True)

    kokoro = Kokoro(str(MODEL_PATH), str(VOICES_PATH))
    try:
        v_mic = kokoro.get_voice_style("am_michael")
        v_onx = kokoro.get_voice_style("am_onyx")
        voice_style = 0.65 * v_mic + 0.35 * v_onx
    except Exception:
        voice_style = "am_michael"

    sr = 24000
    chunks = [np.zeros(int(0.08 * sr), dtype=np.float32)]

    for i, (text, speed, pause_sec) in enumerate(SCRIPT_BLOCKS):
        audio, sr = kokoro.create(text, voice=voice_style, speed=speed, lang="en-us")
        trimmed = trim_silence(np.asarray(audio, dtype=np.float32))
        fade_n = min(int(0.012 * sr), len(trimmed) // 4)
        if fade_n > 2:
            ramp = np.linspace(0.0, 1.0, fade_n, dtype=np.float32)
            trimmed[:fade_n] *= ramp
            trimmed[-fade_n:] *= ramp[::-1]
        chunks.append(trimmed)
        chunks.append(np.zeros(int(pause_sec * sr), dtype=np.float32))
        print(f"[voiceover] Segment {i + 1}/{len(SCRIPT_BLOCKS)} ({len(trimmed)/sr:.2f}s + {pause_sec:.2f}s pause)")

    full = np.concatenate(chunks)
    peak = float(np.max(np.abs(full))) or 1.0
    full = (full / peak) * 0.90

    tmp_wav = out_mp3.with_suffix(".tmp.wav")
    pcm16 = np.clip(full * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(str(tmp_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm16.tobytes())

    subprocess.run(
        [
            "ffmpeg", "-y",
            "-i", str(tmp_wav),
            "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
            "-ar", "44100",
            "-ac", "2",
            "-c:a", "libmp3lame",
            "-b:a", "192k",
            str(out_mp3),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    tmp_wav.unlink(missing_ok=True)

    dur = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(out_mp3),
        ],
        text=True,
    ).strip()
    print(f"[voiceover] Wrote {out_mp3} (exact duration = {float(dur):.4f}s)")


if __name__ == "__main__":
    main()

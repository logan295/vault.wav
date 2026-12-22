# .womp media skills

Codex uses the folders here. Claude Code uses the same files through
relative links in `.claude/skills/`. These tools run separately from the
desktop app.

For offline checks, use Python 3.10+ with FFmpeg and ffprobe on PATH.
Run these commands from the repository root with your own media paths.

```sh
python3 .agents/skills/audio-listening/scripts/look_at_audio.py "track.wav" --outdir work/looks
python3 .agents/skills/watch/scripts/watch.py "show.mp4" --engine local --no-whisper --out-dir work/frames
```

[Audio listening](audio-listening/SKILL.md) measures loudness and renders
waveforms and spectrograms. [Watch](watch/SKILL.md) extracts timestamped
frames. URL downloads require yt-dlp. Cloud descriptions and transcription
are optional and can send media to a provider. Keep credentials outside the
checkout.

The scripts come from `claude-audio-listening-skill-main.zip` and
`claude-video-main.zip` ([watch license](watch/LICENSE)). The skill guides
include .womp-specific local usage and private key setup.

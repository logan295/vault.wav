# Optional OpenRouter setup

Use `look_at_audio.py` for local analysis without an account. The relay
uploads audio to OpenRouter and may incur charges. Confirm the user wants
this before using it with a track.

1. Create a dedicated key in [OpenRouter settings](https://openrouter.ai/settings/keys)
   and choose a spending limit.
2. Set `OPENROUTER_API_KEY` privately in the environment that launches the
   agent, or use a private editor to save a copy of
   [config.example.json](../config.example.json) at
   `~/.config/audio-listening/config.json`. Replace the placeholder there.
   Keep the file readable only by its owner. Never paste the key into a
   chat, command line, or repository file.
3. From the skill directory, run
   `python3 scripts/describe_audio.py --check-key >/dev/null`. Exit code 0
   means the script found a key. This check makes no network request and
   does not verify the account balance or key validity.

# Voice call hold lines

`connecting-*.m4a` play while a voice call connects, `nudge-*.m4a` are the reminders for a quiet call, and `walk-*.m4a` are what the moon says as it walks a text-chat visitor to a page (`src/app/modules/copilot/holdAudio.ts`). The three short thinking lines, greetings and quips also use the English call voice, Pocket TTS Marius. Render when the English host is idle through the VPS gateway.

```bash
curl -fsS -X POST http://127.0.0.1:18800/tts -H 'content-type: application/json' -H 'x-speech-project: design-bakery' \
  -d '{"text":"Almost there. Thanks for waiting.","stack":"english-fast","lang":"en","voice":"marius"}' > clip.pcm
```

The response is 24 kHz mono PCM16. Target −21 dBFS RMS with a −2 dBFS peak ceiling, trim long leading silence and check decoded levels after AAC encoding. Update the matching line and asset version in `holdAudio.ts` when replacing clips.

## Replies read aloud

Outside a call the chat also reads its typed replies aloud (`speakReply` in `holdAudio.ts`, TASK-DB-0165). Those are not
files here: the API makes each reply's clip in the same voice through the speech gateway and keeps it in Octo
(`backend/src/copilot/speech.ts`). The speaker button in the chat's top bar switches it off; the choice is kept in
`localStorage` (`db-copilot-voice-off`) and also silences the walk lines. Any click or key stops a reply being read, and
so does starting a call.

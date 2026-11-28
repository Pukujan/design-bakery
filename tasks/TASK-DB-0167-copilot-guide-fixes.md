# TASK-DB-0167: the call's guide leads, follows what it says on screen, and its bubble can be read

**Goal.** Owner, 2026-11-27, with a 95 s screen recording of a call on the Maybe project: "can u find all the issue of this bot, its actions, its summary, not leading directly to grpahwalk or not following up with question, or being a good guide, as well as any other issue, including its chat bubble cut off". Then, after the list of findings and the plan: "yeah thats fine go". ("Graph walk" is taken as the tour, `tour_next`, and the walk through a page's passages; nothing in the repo is called that.)

**Found (frames every 2 s and the transcript of the recording).**
- Talked about one card, showed another: "Maybe is a good place to start" while the list scrolled 3.5 screens past Maybe (card 01) and stayed on Agent Custom Setup (09) for 30 s (`scrollThroughList`).
- Did not lead: "let's look at the projects" went to the list, praised Maybe, then asked "Want me to open the Maybe project page?". `SYSTEM` said "offer it and wait for a yes"; `VOICE_NOTE` said not to ask; the model followed `SYSTEM`.
- Ended turns on permission and either/or questions ("Want the highlights or the deeper dive?"), answered with "Sure".
- Pitched Maybe five times (0:10, 0:25, 0:50, 1:07, 1:30); "Okay" brought a fresh pitch instead of a step.
- "Sure." twice, 3 s apart, during an 8 s turn: two replies ("Opening the Maybe project page now…", then "Yes, and the page is already on your screen…"). LiveKit 1.8.8 runs one `on_user_turn_completed` at a time and queues the next.
- "Hmm. I see. Let me think here." for a plain yes; the bubble showed the whole filler line while the clip stopped at a pause.
- The summary announced itself ("I'll summarize the maybe page for you now") and read the description out; the moon sat on the Highlights list and the Voice Agents chip (the scrolling moon rests at 62 % across).
- Bubble: first 117 characters of the reply for the whole reply, so the question it ended on was never shown; off the top of the window with the moon at the top-left; tilted up to ±28° with the moon; over "Go silent". The pill covered the hero's subtitle. The thinking dots looked like a wide empty bar. "AI Pujan" label only while the agent acted.

**Done.**
- `route.ts`: the chat's "offer and wait for a yes" is for text chats only; `VOICE_NOTE` gains a Guiding block ("show me the projects" calls `tour_next`; never pitch a project from another page; a short yes means the next step; end on what comes next as a statement, never a question or an either/or; never offer to open a page). Summaries start with the first passage, in the model's own words. A call turn carries `[On this call you have already described: …]` (`walk.ts` `describedNote` / `namedProjects`).
- `walk.ts` `nextTourStop(said, seen, here)`: the tour skips the pages visited in this conversation (`seen`, sent by the page) and the one on screen, not every stop named. `tools.ts` tour, summary and passage descriptions updated to match.
- `textFilter.ts`: "I'll summarise / let me summarize / here's a summary" before a tool call is dropped.
- `voice-agent/agent.py` `queued_repeat`: a queued turn that repeats the one being answered, or is another plain yes, is dropped (recorded as ignored, "asked again while waiting").
- `store.ts`: `seen` sent with each turn; `showNamedCard` scrolls a list answer to the card it names and perches beside its title (else the old scroll). `agentCursor.ts`: the scrolling moon rests in the right margin and unperches.
- `holdAudio.ts`: filler lines carry `beats`, the bubble shows only those heard (`beatsHeard`); `startThinking(…, { brisk })` uses the "okay, one moment" clips for a plain go-ahead (`goAhead.ts`).
- `MoonCursor.tsx` + `speechFollow.ts`: the bubble shows the sentence being spoken (14 chars/s from the first agent audio of the reply), holds through gaps, ends on the last sentence; opens below the moon near the top (`bubbleBelow`); bubble and label sit outside `.moon-body` so they do not roll or spin; the moon keeps above the pill's span; dots bubble is compact (`AnimatePresence mode="wait"`); label shows for the whole call.
- `VoiceOrb.tsx` sets `html[data-call-pill]`: `.work-hero` and `main` leave 96 px for the pill.

**Evidence (before merge).** Backend build, frontend `tsc` and eslint clean. `pnpm test:copilot-tools` (tour by `seen`, named projects), `-stream` (8 cases, summary preamble), `-follow` (new: bubble sentence, bubble side, named card, filler beats, go-ahead), `-chips`, `-cite`, `-speech`, `-order`, `-lanes`, `-memory`, `-truncation`, `-exempt` and `test:sim-harness` pass. Voice worker: 28 unit tests pass with livekit-agents 1.8.8 (6 new in `tests/test_queued_repeat.py`). In the browser pane at 1440×900 on the Vite dev server (`?voiceDemo=speaking`): the Maybe hero copy ends at 756 px, the pill starts at 802 px; the moon at the top-left shows its bubble below (142 to 228 px), not inside `.moon-body`; aimed at "Go silent" the moon stays at 774 px and the bubble does not cover the button, and the bubble anchor has no transform while the body rolls; on `/#work` a reply naming Riley scrolls Riley's card into view and the moon perches at its title. `test:copilot-news` and `test:voice-redial` fail on `main` too (old prompt wording; the fake store lacks `apiStatus`); neither is in CI.

**Not done.**
- Not tried on a real call: the prompt changes need the owner's voice on www after deploy (repeat the recording's script: "let's look at the projects", "okay", "sure", "summarise it").
- Speed: the Haiku key still answers 401 (DB-0166), so a step takes 2 to 3 s on DeepSeek. The owner's to renew.
- The bubble's pace is an estimate (14 chars/s); the speech gateway reports no word timings.

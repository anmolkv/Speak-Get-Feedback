# Speak & Get Feedback

A speaking-practice tool that scores **how a learner sounds and comes across** when they reply to someone: intonation, stress, pace, pauses, politeness, directness and firmness. It follows the **Spoken Delivery Scoring Rules** (Level 1) and uses the same look as the Speech Feedback tool.

## Run it

Double-click `Start.command` (macOS). It starts a small local server on port 8424 and opens the tool in your browser. Use Chrome or Edge for speech-to-text.

## How it works

1. Pick a task on the roadmap: Ask to repeat, Opening position, Validate first, Pushback, Indirect request.
2. Press **Hear it** to hear the other person's line.
3. Press the red mic button (or Space), reply, and press it again to stop.
4. Feedback opens with a score out of 10:
   - **Manner 5**: required moves (and their order), politeness, directness, firmness, not-allowed language, word–voice mismatches
   - **Voice 3**: tone at sentence ends, stress on key words, pitch variety
   - **Fluency 1**: pace, pauses inside phrases, fillers
   - **Grammar 1**: errors that count in speech (LanguageTool, with offline checks as a fallback)
   - Bands: 8–10 Secure · 5–7 Developing · 0–4 Beginning. Gate checks, caps and "no double penalty" follow the rules doc. Accent is never scored.

No microphone? Use the keyboard button next to the recorder to type a reply. **Fill a test reply** loads the scripted developer test cases from the rules doc and shows whether the tool's score matches the expected one.

## Files

- `delivery.js`: the delivery tasks, the fixed scoring rules, the audio analysis (pitch, loudness, pauses) and the feedback
- `delivery.css`: styles added for this tool
- `index.html`, `script.js`, `style.css`, `theme-new.css`, `motion.js`, `notch.js`, `theme.js`, `transition.*`: the shared app shell from Speech Feedback

## Known limits

- Thresholds are starting values; calibrate on 30–50 real Level 1 recordings.
- Browser speech-to-text adds no punctuation, so each recognised phrase is treated as a sentence.
- Tasks with several prompts in a row are scored one reply at a time.

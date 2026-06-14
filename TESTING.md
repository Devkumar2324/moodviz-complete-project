# 🧪 MoodViz Testing Guide

Follow this checklist top to bottom. Each section builds on the last —
do them in order so you know exactly where something breaks if it does.

---

## 0. Pre-flight checks (30 seconds)

```bash
# Both terminals should be running:
npm run dev
```

Open two things:
- Browser: http://localhost:3000
- Browser DevTools → **Console** tab (keep this open the whole time — errors show here first)

✅ **Pass if:** Page loads with dark background, "MoodViz" header, and an upload box in the center.
❌ **If blank/white screen:** Check terminal for build errors. Usually a typo in a file you edited.

---

## 1. Backend health check (1 minute)

Open a new browser tab and go to:
```
http://localhost:4000/health
```

✅ **Pass if:** You see `{"status":"ok","version":"1.0.0"}`

Then check your **backend terminal** — it should show on startup:
```
🎵 MoodViz Backend running on port 4000
   HuggingFace: ✅ Configured   ← (or ⚠️ Not set, both are fine)
```

❌ **If this page doesn't load:** Backend isn't running. Check `cd backend && npm run dev` for errors (often a missing `.env` file or port 4000 already in use).

---

## 2. Demo mode — no upload needed (2 minutes)

This tests the **visualizer engine** in isolation, without touching audio at all.

1. On the right sidebar, click each mood button one at a time: **Happy → Sad → Tense → Calm → Energetic → Melancholic**

For each one, check:
- [ ] The canvas visual **changes shape/style** (starburst vs waves vs bars vs breathing circle)
- [ ] The **colors change** (amber/yellow for happy, blue for sad, red for tense, teal for calm)
- [ ] The **Energy / Valence / Tension bars** in the sidebar update to different values
- [ ] The mood **icon and label** at top of sidebar update

✅ **Pass if:** All 6 moods look visibly distinct. This proves the canvas rendering and mood system both work — independent of audio.

❌ **If clicking buttons does nothing:** Open Console — look for a red error mentioning `setMoodManually` or `onMoodOverride`. This means the wiring between `MoodPanel` and `page.tsx` is broken — check your `page.tsx` has `setMoodManually` (not the old placeholder).

---

## 3. File upload — first song (2 minutes)

1. Drag an MP3/WAV file onto the upload zone (or click "Choose File")

✅ **Pass if, in order:**
- [ ] "Analyzing mood..." badge appears at top within ~1 second
- [ ] Badge disappears within 1–5 seconds
- [ ] A mood is now shown in the sidebar with a **confidence %**
- [ ] The visualizer canvas updates to match that mood's colors/style
- [ ] An audio player bar appears at the bottom with your filename

❌ **Troubleshooting:**
| Symptom | Cause | Fix |
|---|---|---|
| "Analyzing..." never disappears | Backend not responding | Check backend terminal — if no `Analyzing: yourfile.mp3` log appears, the fetch never reached it (check `NEXT_PUBLIC_API_URL` in `frontend/.env.local`) |
| Red "⚠️ ... using demo mode" banner | Backend returned `fallback:true` or errored | Normal if no HF key — the in-browser analyzer should still kick in. Confirm mood still updates. |
| Every song shows "tense" | Old bug — fallback was reading raw bytes | Make sure you applied the `useMoodAnalysis.ts` fix from earlier |
| Nothing happens at all, no badge | File type rejected | Check Console for "Please upload an audio file" alert — try a different file (.mp3/.wav) |

---

## 4. Playback + real-time beat reaction (3 minutes)

1. Click the **▶ play button** on the audio player

✅ **Pass if:**
- [ ] Audio actually plays (you hear sound)
- [ ] In the sidebar, a **"Live Beat"** section appears with a pulsing dot
- [ ] The pulsing dot and "Beat!" label react **in time with the music's rhythm**
- [ ] The visualizer canvas particles/bars/waves **pulse on beats**, not just on a fixed loop
- [ ] The Energy bar in the sidebar fluctuates as the song plays (not static)

This is the most important test — it proves **Web Audio API beat detection** is working.

❌ **Troubleshooting:**
| Symptom | Cause | Fix |
|---|---|---|
| No sound at all | Browser autoplay block | Click the play button again, or check system volume / audio player volume slider |
| Sound plays but visuals are static | `useAudioAnalyzer` not connected | Check Console for `AudioContext` errors — Safari sometimes needs a user gesture first (click play again) |
| Console error: "already connected" or "InvalidStateError" | `createMediaElementSource` called twice on same element | This happens if you re-upload without using the new "New Song" button properly — refresh the page and try again |

2. Click **⏸ pause**

✅ **Pass if:** Audio stops, beat indicator stops pulsing, visualizer settles into a calmer idle animation.

3. Drag the **seek bar** to jump to a different part of the song

✅ **Pass if:** Audio jumps to that position and keeps playing/visualizing correctly.

---

## 5. Draw Mode (2 minutes)

1. Click **✏️ Draw Mode** in the header (it should highlight amber/active)
2. A color picker should appear on the bottom-left
3. Click and drag on the canvas to draw a shape (a circle, squiggle, anything)
4. Release the mouse

✅ **Pass if:**
- [ ] Your drawn line appears immediately while dragging
- [ ] After releasing, the shape **stays on screen**
- [ ] If a song is playing, the shape **pulses/glows** in sync with the beat
- [ ] Drawing a second shape doesn't erase the first
- [ ] Clicking a different color swatch changes the color of your *next* drawing

5. Click **Clear** in the header

✅ **Pass if:** All drawn shapes disappear, and the "Clear" button itself disappears (since `shapes.length === 0`).

❌ **If drawing does nothing:** Check Console for errors from `DrawingCanvas.tsx`. Also confirm Draw Mode is actually "on" (button should look highlighted, not just hovered).

---

## 6. Upload a SECOND song — "New Song" feature (2 minutes)

This is the feature we just added — test it carefully.

1. With a song already loaded and playing, click **🔄 New Song** in the header
2. Choose a different audio file

✅ **Pass if:**
- [ ] The previous song **stops playing** automatically
- [ ] "Analyzing mood..." appears again for the new file
- [ ] The audio player bar updates to show the **new filename**
- [ ] The mood/visualizer updates to reflect the **new song's mood** (should differ from the first song if it's a different genre/energy)
- [ ] Pressing play on the new song works and beat detection still functions
- [ ] No duplicate audio players appear, no overlapping sound

3. Repeat with a 3rd song — same checks.

❌ **Troubleshooting:**
| Symptom | Cause | Fix |
|---|---|---|
| Two audio players visible | `key={audioUrl}` missing on `<AudioPlayer>` | Confirm that prop is present in `page.tsx` |
| Beat detection stops working after 2nd song | `MediaElementSourceNode` reused on new element | This is fixed by the `key` remount — confirm AudioPlayer fully remounts (check React DevTools "Components" tab, AudioPlayer should unmount/remount) |
| Old song's audio keeps playing in background | Object URL not revoked / old `<audio>` not paused | Confirm `handleFileUpload` calls `URL.revokeObjectURL` on the old URL (already in the fix) |

---

## 7. WebSocket connection (1 minute)

1. Open DevTools → **Network** tab → filter by **"WS"**
2. Upload a song (this triggers `connectWs()`)

✅ **Pass if:**
- [ ] A connection to `ws://localhost:4000` appears with status **101 Switching Protocols**
- [ ] A green **"Live"** indicator appears in the top-right header
- [ ] Clicking on the WS connection in DevTools → "Messages" tab shows a `{"type":"connected",...}` message

❌ **If no "Live" indicator:** Check backend terminal for `WS client connected` log. If missing, the frontend never opened the socket — check `NEXT_PUBLIC_WS_URL` in `.env.local`.

---

## 8. Error handling / edge cases (3 minutes)

Try to break it on purpose — a good demo survives these:

1. **Upload a non-audio file** (e.g. a `.jpg` or `.txt`)
   - ✅ Should show an alert "Please upload an audio file" and not crash

2. **Upload a very short audio clip** (1-2 seconds)
   - ✅ Should still analyze without crashing (check Console for errors in `analyzeAudioLocally`)

3. **Stop the backend** (`Ctrl+C` in backend terminal) and upload a song
   - ✅ Should show the demo-mode warning banner, but the **in-browser analyzer should still produce a mood** and visuals should still work
   - This proves your demo survives even if the backend dies mid-presentation

4. **Rapidly click mood buttons** (Happy → Tense → Calm → Happy, fast)
   - ✅ Visualizer should smoothly transition each time without flickering/crashing

5. **Resize the browser window** (make it narrower, like a laptop screen vs ultra-wide)
   - ✅ Canvas should resize and redraw correctly, sidebar should remain usable

---

## 9. Production build test (5 minutes — do this before deploying)

A dev server hides some bugs that only appear in production builds.

```bash
cd frontend
npm run build
```

✅ **Pass if:** Build completes with no red errors (yellow warnings are usually OK).

❌ **If build fails:** Read the error carefully — usually a TypeScript type error. The error message tells you the exact file and line.

Then test the production build locally:
```bash
npm run start
```
Visit http://localhost:3000 and repeat tests 2–7 above.

✅ **Pass if:** Everything behaves the same as in dev mode.

---

## 10. Final pre-hackathon checklist

- [ ] All 6 demo moods work without any upload (your bulletproof fallback)
- [ ] At least 2 real songs tested with different moods produce different visuals
- [ ] Beat detection visibly syncs to music
- [ ] Draw Mode works and shapes pulse to the beat
- [ ] "New Song" lets you switch tracks without refreshing the page
- [ ] Backend can be killed and the app still works (in-browser fallback)
- [ ] Production build (`npm run build`) succeeds with no errors
- [ ] You have 3 test songs ready: one happy/upbeat, one sad/slow, one tense/intense
- [ ] You have a 60-second screen recording as backup in case live demo fails

---

## Quick command reference

```bash
# Run everything
npm run dev

# Test backend alone
curl http://localhost:4000/health

# Test analyze endpoint directly (replace path with a real audio file)
curl -X POST http://localhost:4000/api/analyze \
  -F "audio=@/path/to/song.mp3"

# Production build check
cd frontend && npm run build
```

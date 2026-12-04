# Brag Plan: ExamSecure (Dual-Interface Examination System)

## What is this app?
ExamSecure is a full-stack institutional examination and proctoring platform that separates Gemini AI exam authoring and analytics from a focus-monitored student test room behind strict Role-Based Access Control.

## The angle
Instead of generic slides about "online testing," follow one real exam from **Author → Proctor → Evaluate**: a faculty member turns a topic into multi-format questions with Gemini AI Studio, a student answers inside a focus-guarded fullscreen room with live autosave and strike detection, and instant auto-grading renders an activity-ring transcript and CSV export.

## Hook (first 2–3 seconds)
Open on ExamSecure's architectural grid (`#090E1A` Obsidian Slate transitioning cleanly with Cobalt `#3B82F6` & Teal `#14B8A6` accents): the `ExamSecure` shield mark locks in alongside the verbatim hero headline — *"High-stakes exams engineered for academic precision."* — followed by the three signature telemetry counters (`7 Question Modalities`, `< 2s Auto-Save Latency`, `100% Audited Events`).

## Key moments (the middle)
- **Author (`AIChatAssistantModal` & `QuestionBuilderPage`)**: Prompt Gemini Multimodal AI Studio with a topic (`"Operating Systems · Deadlocks"`), preview generated `MCQ` / `NUMERICAL` / `TRUE_FALSE` items across the 7 supported modalities, and trigger the 1-click import badge.
- **Proctor (`ExamPortalPage` & `PersistentExamHeader`)**: Live student question card (`#FFFFFF` / `#111827` surface) with countdown timer (`44:58`), option selection triggering `Saving...` → `Saved`, Question Navigator palette tiles updating green, and a simulated tab-switch alert bumping `Strikes 0/3` → `1/3` (`Warning Logged`).
- **Evaluate (`ExamResultPage` & `AdminDashboardPage`)**: Circular score ring sweeps to `92%` (`Passed`), showing side-by-side itemized grading and one-click RFC 4180 CSV gradebook export.

## Outro / punchline
Clean lockup on `ExamSecure` shield + *"Two dedicated interfaces, one unified system."* + `github.com/sagarrr217/exam-system`.

## User flow worth showing
1. **Entry / Author**: Faculty opens Gemini AI Studio → generates structured questions → imports to exam draft.
2. **Key Action / Proctor**: Student selects answers in focus-locked exam room (`Saved` sync) while Focus Guard logs `Strikes 1/3`.
3. **Result / Evaluate**: Instant submission grading animates the score ring (`92% Passed`) and unlocks CSV gradebook export.

*(Note: All student/exam names shown in the composition use plausible fictional placeholders — e.g., "CS-301 · Operating Systems", "Sample Candidate" — never rows from `backend/prisma/dev.db`.)*

## Tone
- Preset: `polished`
- Creative direction: Informative institutional precision — crisp architectural typography, smooth transitions, zero hype clutter, real product UI doing its job.
- Interpretation: 4 unhurried scenes with clean motion, generous settled reading holds, and restrained audio accents.

## Format: landscape — 1920x1080 (30fps)
## Duration: 22.93s (within 15–25s)

## Visual identity (from the project)
- Background (Obsidian Slate Dark): `#090E1A` | Surface: `#111827` | Tray: `#1E293B`
- Background (Nordic Academic Light accents / cards): `#F8FAFC` / `#FFFFFF`
- Accent Primary (Cobalt): `#3B82F6` (dark) / `#1D4ED8` (light)
- Accent Secondary (Teal): `#14B8A6` | Success: `#10B981` | Warning: `#F59E0B`
- Text: `#F8FAFC` (primary dark), `#CBD5E1` (secondary), `#0F172A` (light surface)
- Display font: `Plus Jakarta Sans` (+ italic `Fraunces` accent)
- Body font: `Inter`
- Mono / Tabular metrics font: `JetBrains Mono`
- Strongest visual elements: `BrandMark` shield-check icon, `.bg-subtle-grid` 48px background, `PersistentExamHeader` timer & strike pill, `QuestionPalette`, and `ExamResultPage` circular score ring.

## Share copy (draft)
Built ExamSecure: an institutional exam platform where Gemini AI generates 7 question formats, Focus Guard audits tab switches in real time, and auto-grading delivers instant transcripts and CSV exports.

## Audio direction
- Role: Steady warm bed with restrained, motion-matched UI accents
- Music: `happy-beats-business-moves-vol-12-by-ende-dot-app.mp3` (steady and clean, suited to `polished`)
- Music treatment: Start at `0.00s`, volume `0.28`, subtle fade-in `0.4s`, gentle fade-out over the final `1.5s` under the `ExamSecure` outro lockup.
- Music cue guidance: Bundled preset read from `assets/music/cues/happy-beats-business-moves-vol-12-by-ende-dot-app.music-cues.md` (`109.96 BPM`).
  - Strong cue targets: `8.74s` (AI batch import confirmation), `13.11s` (Focus Guard strike alert), `17.47s` (score ring reveal), `22.93s` (outro lockup / music tail).
  - Beat-grid windows: `2.19s / 2.73s / 3.27s` (3 trust metrics), `5.34s / 6.56s / 7.64s` (AI question format pills, every other beat for reading comfort).
- Audio-reactive treatment: Subtle; modulate hero radial glow and card border presence softly with music RMS. No waveform bars or strobing.
- SFX posture: Minimal, low high-frequency risk (`sfx-analysis.md` safe picks: `interface/click_003.ogg`, `interface/switch_007.ogg`, `interface/drop_001` or `impact/impactSoft_medium_001.ogg`, `impact/impactBell_heavy_000.ogg` softly for completion).
- Audio-coupled moments:
  - Trust metric badges popping sequentially
  - Simulated click on AI "Import Questions"
  - Student radio option selection (`Saved`) and simulated Focus Guard warning badge
  - Final score ring completion chime
- Restraint rule: Keep SFX volume `0.45–0.65` and never fire harsh bright sounds on rapid ticks.

## Storyboard

### Scene 1 — Hook & Dual-Interface Identity — 4.39s (0.00s–4.39s)
- Visual: `#090E1A` background with `.bg-subtle-grid`. `BrandMark` shield animates in, followed by headline *"High-stakes exams engineered for academic precision."* (with `Fraunces` italic on *academic precision.*). Bottom trust metric row (`7 Question Modalities`, `< 2s Auto-Save Latency`, `100% Audited Events`) settles cleanly.
- Sequential/interaction: Yes — 3 trust metric blocks reveal on alternate beats (`2.19s`, `2.73s`, `3.27s`) and hold until `4.39s`.
- Audio intent: Clean opening warmth; subtle soft tap as the brand and metrics land.
- Audio-coupled idea: Beat-aligned metric arrival.
- Music: `happy-beats-business-moves-vol-12-by-ende-dot-app.mp3`
- Transition mood: soft crossfade → Scene 2

### Scene 2 — Step 01 · Author with Gemini AI Studio — 5.44s (4.39s–9.83s)
- Visual: Split layout recreating `AIChatAssistantModal` + `QuestionBuilderPage`: badge `STEP 01 · AUTHOR`, title *"Gemini Multimodal AI Question Studio"*, prompt bubble typing `"CS-301 Deadlocks · 3 mixed items"`, structured cards appearing for `MCQ`, `NUMERICAL`, and `TRUE_FALSE` across `7 Question Formats`, and a cursor clicking `"Import to Exam"` right near `8.74s`.
- Sequential/interaction: Yes — prompt text appears, 3 question cards slide in sequentially, cursor clicks `"Import to Exam"`.
- Audio intent: Crisp UI click and subtle card landings.
- Audio-coupled idea: Simulated button click + confirmation drop near strong cue `8.74s`.
- Transition mood: clean slide → Scene 3

### Scene 3 — Step 02 · Launch & Proctor — 6.55s (9.83s–16.38s)
- Visual: Recreates `PersistentExamHeader` (`CS-301 Midterm`, `44:58` ticking clock, `Saving...` → `Saved`, `Strikes 0/3`) above `QuestionCard` + `QuestionPalette` (`1–10` navigator tiles). Cursor selects option `A` (tile `1` turns emerald `Answered`), then a simulated tab-switch event fires near `13.11s`, smoothly surfacing the `Focus Guard Telemetry` pill (`Strikes 1/3 · Warning Logged`) without losing answers.
- Sequential/interaction: Yes — option selection → autosave indicator → palette tile turns green → focus-loss alert badge appears.
- Audio intent: Precision tap on selection, calm toggle/alert tone for Focus Guard trigger.
- Audio-coupled idea: Simulated click + Focus Guard warning synchronized near `13.11s`.
- Transition mood: soft crossfade → Scene 4

### Scene 4 — Step 03 · Evaluate, Export & Outro — 6.55s (16.38s–22.93s)
- Visual: Recreates `ExamResultPage` score header on left (animated SVG ring sweeping `0% → 92%`, `Passed` emerald badge, `92/100 Score`, `1 Focus Log`) and `AdminDashboardPage` CSV export card on right (`Print-ready candidate transcripts & CSV exports`). Resolves at `20.2s` into a clean closing lockup: `ExamSecure` shield + *"Two dedicated interfaces, one unified system."* + `github.com/sagarrr217/exam-system`.
- Sequential/interaction: Yes — circular SVG score ring animates up on strong cue `17.47s`, badges confirm, then outro lockup holds cleanly through `22.93s`.
- Audio intent: Satisfying completion bell at `92%` lock-in, then music fades gracefully.
- Audio-coupled idea: Completion ring chime near `17.47s` and gentle fade to `22.93s`.
- Transition mood: fade out

**Music mood for this video:** steady, clean, polished (`happy-beats-business-moves-vol-12-by-ende-dot-app.mp3`)
**Audio summary:** A calm, confident corporate-tech music bed with minimal low-HF UI clicks, card drops, and a single warm completion chime supporting the Author → Proctor → Evaluate product story.

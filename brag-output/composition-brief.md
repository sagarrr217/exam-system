# Hyperframes Composition Brief: ExamSecure

## Objective
Create a 22.93s polished launch-style informative video for **ExamSecure** (Dual-Interface Examination System).

## Output
- Composition directory: `brag-output/composition/`
- Rendered video: `brag-output/brag.mp4`
- Format: landscape — 1920x1080 (30fps)
- Duration: 22.93s

## Source Material
- Project root: `c:\Users\Lenovo\Desktop\5th SEM project`
- Primary files read:
  - `frontend/index.html`
  - `frontend/src/index.css`
  - `frontend/src/pages/LandingPage.tsx`
  - `frontend/src/pages/admin/AdminDashboardPage.tsx`
  - `frontend/src/pages/admin/QuestionBuilderPage.tsx`
  - `frontend/src/components/admin/AIChatAssistantModal.tsx`
  - `frontend/src/pages/student/ExamPortalPage.tsx`
  - `frontend/src/components/PersistentExamHeader.tsx`
  - `frontend/src/components/QuestionCard.tsx`
  - `frontend/src/components/QuestionPalette.tsx`
  - `frontend/src/pages/student/ExamResultPage.tsx`
  - `frontend/src/components/BrandMark.tsx`
  - `README.md`
- Product name: **ExamSecure** (Dual-Interface Examination System)
- Tagline / strongest claim: *"High-stakes exams engineered for academic precision."*
- Key UI / visual moments to recreate:
  1. `BrandMark` shield-check icon + hero typography (`Plus Jakarta Sans` + `Fraunces` italic accent) + `.bg-subtle-grid` + 3 telemetry counters (`7 Question Modalities`, `< 2s Auto-Save Latency`, `100% Audited Events`).
  2. `AIChatAssistantModal` + `QuestionBuilderPage` generating `MCQ`, `NUMERICAL`, and `TRUE_FALSE` items across `7 Question Formats` with 1-click import.
  3. `ExamPortalPage` + `PersistentExamHeader` (`44:58` timer, `Saving...` → `Saved`, `Strikes 0/3` → `1/3`), `QuestionCard`, and `QuestionPalette` (`1–10` navigator grid).
  4. `ExamResultPage` SVG circular score ring (`92%`, `Passed`) + `AdminDashboardPage` one-click RFC 4180 CSV gradebook export.
- Copy that must appear verbatim:
  - `ExamSecure`
  - `High-stakes exams engineered for academic precision.`
  - `7 Question Modalities`
  - `< 2s Auto-Save Latency`
  - `100% Audited Events`
  - `Gemini Multimodal AI Question Studio`
  - `Focus & Browser Guard`
  - `Print-ready candidate transcripts & CSV exports`
  - `Two dedicated interfaces, one unified system.`

## Creative Direction
- Tone preset: `polished`
- Creative direction: Informative institutional precision — crisp architectural typography, real UI workflows, unhurried reading holds, restrained motion and audio.
- Interpretation: 4 clean scenes (`Author → Proctor → Evaluate` framed by ExamSecure's brand hook and lockup) with deliberate motion, soft crossfades/slides, and zero cluttered hype.
- Angle: Show one real exam's end-to-end journey through both RBAC-isolated interfaces rather than generic bullet slides.
- Hook: Shield lockup + `"High-stakes exams engineered for academic precision."` over the Obsidian Slate (`#090E1A`) subtle grid and 3 crisp telemetry counters.
- Outro / punchline: `"Two dedicated interfaces, one unified system."` + `ExamSecure` + `github.com/sagarrr217/exam-system`.
- Avoid:
  - Generic SaaS language
  - Abstract filler visuals
  - Real student/admin PII from `dev.db` (use plausible fictional placeholders like `CS-301 · Operating Systems` and `Sample Candidate`)

## Visual Identity
- LOOK: Obsidian Slate dark ground (`#090E1A`, 48px hairline grid `rgba(255,255,255,0.045)`) paired with Nordic Academic crisp white/slate cards (`#111827` surface, `#1E293B` tray, `#FFFFFF` light card contrast moments); primary Cobalt (`#3B82F6` / `#1D4ED8`), Teal (`#14B8A6`), Success Emerald (`#10B981`), Warning Amber (`#F59E0B`); display `Plus Jakarta Sans` (800) with `Fraunces` italic (600) emphasis, body `Inter`, tabular numbers `JetBrains Mono`.
- BANNED: Generic neon cyber gradients, bouncy cartoon scaling on UI cards, waveform bars, strobing pulses.

## Storyboard
Use `brag-output/brag-plan.md` as the creative contract.

Scene summary:
1. **Hook & Identity (`scene-1-hook`)** — `0.00s–4.39s` (`4.39s`) — `BrandMark`, `"High-stakes exams engineered for academic precision."`, and 3 trust counters (`7 Question Modalities`, `< 2s Auto-Save Latency`, `100% Audited Events`) landing on alternate beats.
2. **Author with Gemini AI Studio (`scene-2-author`)** — `4.39s–9.83s` (`5.44s`) — `STEP 01 · AUTHOR`: prompt typed into Gemini AI Studio (`CS-301 · Deadlocks`), 3 structured cards (`MCQ`, `NUMERICAL`, `TRUE_FALSE` from `7 Question Formats`) arrive sequentially, cursor clicks `"Import to Exam"` synced near strong cue `8.74s`.
3. **Proctored Exam Room (`scene-3-proctor`)** — `9.83s–16.38s` (`6.55s`) — `STEP 02 · PROCTOR`: `PersistentExamHeader` + `QuestionCard` + `QuestionPalette` (`1–10`). Cursor selects option A → `Saving...` → `Saved`, tile `1` turns emerald, then tab-switch triggers `Focus Guard Telemetry` (`Strikes 1/3 · Warning Logged`) near strong cue `13.11s`.
4. **Instant Transcript, Export & Outro (`scene-4-evaluate`)** — `16.38s–22.93s` (`6.55s`) — `STEP 03 · EVALUATE`: SVG score ring sweeps `0% → 92%` (`Passed`) near strong cue `17.47s`, paired with CSV export card, resolving cleanly at `19.66s` into the closing `ExamSecure` lockup holding through `22.93s`.

## Audio
- Audio role: Steady warm bed with restrained, motion-matched UI accents
- Audio arc: Calm opening at 0.28 volume → crisp clicks/drops for Author & Proctor interactions → warm completion bell on the 92% score ring → gentle 1.5s fade-out under the closing lockup.
- Music: `happy-beats-business-moves-vol-12-by-ende-dot-app.mp3`
- Music treatment: `data-start="0"`, `data-duration="22.93"`, `data-volume="0.28"`, `data-fade-in="0.4"`, `data-fade-out="1.5"`.
- Music cue guidance: Bundled cue preset `assets/music/cues/happy-beats-business-moves-vol-12-by-ende-dot-app.music-cues.json` (`109.96 BPM`).
  - Strong cue targets: `8.74s` (AI Import click/confirm), `13.11s` (Focus Guard strike alert), `17.47s` (Score ring lock-in).
  - Beat-grid windows: `2.19s / 2.73s / 3.27s` (hook trust metrics), `5.34s / 6.56s / 7.64s` (AI question cards).
- Audio-reactive treatment: Subtle; extract audio RMS/frequency bands if Python/FFmpeg succeed, and modulate background radial glow opacity/scale softly (±4%) on the hero and result ring. No waveform bars or strobing.
- SFX selection guidance: Safe low/medium HF picks from `sfx-analysis.md`:
  - `interface/drop_001.ogg` (subtle card landings / import confirmation)
  - `interface/click_003.ogg` (cursor clicks on Import and Option A)
  - `interface/switch_007.ogg` (Focus Guard strike state toggle)
  - `impact/impactSoft_medium_001.ogg` (clean section entrance)
  - `impact/impactBell_heavy_000.ogg` (softly at `0.50` volume on `92% Passed` ring completion)
- Audio files: Copy chosen music, cue JSON, and selected SFX into `brag-output/composition/assets/`.

## Hyperframes Instructions
- Follow `hyperframes` (`format.md`, `motion.md`, `look.md`) and `hyperframes-cli` (`lint`, `check --json`, `snapshot --review`, `render`).
- Use sub-compositions (`compositions/scene-1-hook.html`, `compositions/scene-2-author.html`, `compositions/scene-3-proctor.html`, `compositions/scene-4-evaluate.html`) mounted inside `index.html`, with `data-composition-variables` on `<html>`, `gsap.timeline({ paused: true })` with `fromTo`, `window.__timelines[id] = tl`, and relative `assets/...` paths.
- Keep `Fraunces` and `Plus Jakarta Sans` either via Google Fonts / bundled `Inter` + `JetBrains Mono` (note: bundled fonts resolve natively; if using `Plus Jakarta Sans` or `Fraunces`, check `hyperframes check` font rules and include `@font-face` or use `Inter` + `Playfair Display` + `JetBrains Mono` from the bundled list if external `.woff2` isn't bundled locally—verify with `hyperframes check --json`!).
- Validate with `hyperframes check --json` (zero errors, verified WCAG contrast coverage > 0, no overflow/overlap errors), inspect snapshots, and render to `../brag.mp4`.

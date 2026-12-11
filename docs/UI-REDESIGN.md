# UI redesign — what changed and why

Front-end only (`frontend/`). The API contract, FastAPI service and every
existing function are untouched: same endpoints, same payloads, same
English/Hindi strings, same dark/light switch. This document is the short
changelog for the visual and interaction pass.

## Why

The old UI was honest but flat: five blocks competed on the result screen,
the detector card was the only thing on the page, and the mascot was a CSS
face that could not carry the product's personality. Nothing invited a
second visit or a forward to a parent. The redesign keeps the credibility of
a safety tool and adds one memorable moment plus a reason to come back.

## What changed

### 1. Design system (`src/styles/app.css`)

- Tokens for colour, radius, space (4→96 px), type scale, elevation and
  easing; one source of truth for both themes.
- Type scale pushed further: `Space Grotesk` display sizes are fluid
  (`clamp`), mono labels are smaller and letter-spaced, body copy sits on a
  1.55 line height.
- Spacing rhythm on an 8 px grid, section padding on a 3-step scale.
- Depth without noise: layered shadows, a 1 px gradient border on the
  onboarding card, a single blurred `aurora` layer, grain overlay.
- Lime stays reserved for "safe" and the primary action; coral only for
  danger; amber for "verify". In light mode lime darkens (`#c8f13f`) so the
  primary button keeps contrast on white.
- Focus is always visible (`:focus-visible` ring in the band accent), and
  `prefers-reduced-motion` disables every animation and transition.

### 2. One real 3D buddy (`components/Buddy.tsx`, `components/BuddyScene.tsx`)

- `react-three-fiber` + `drei` character built from primitives: rounded
  body and head, glass visor, emissive eyes, shield emblem, antenna orb and
  a rotating halo.
- Four states — `idle`, `thinking`, `alarmed`, `relieved` — drive body
  colour, emissive glow, posture, blink rate, eye shape, mouth curve and arm
  lift, all damped so state changes read as emotion, not a swap.
- It tracks the pointer (head turns, body leans) and reacts the moment the
  score lands, because the canvas receives the verdict as a prop.
- One canvas in the whole app. It is `React.lazy`-loaded 260 ms after first
  paint, paused by `IntersectionObserver` when scrolled away, DPR-capped at
  1.5, and shadow/post-processing free (~4 k triangles, 2 lights + a point
  glow).
- Fallbacks: a static SVG twin with the same silhouette when WebGL is
  missing, when the chunk cannot load, and under reduced motion.

### 3. The analysis spectacle (`components/ScanSpectacle.tsx`)

- Canvas 2D, no extra dependency. Words from the pasted text stream in
  toward a scanning beam, dissolve into particles, and the shield
  assembles from those particles; a travelling glint runs the outline, then
  the fill washes in.
- On a bad verdict the shield cracks from an impact point, glass shards fly,
  and the outline burns coral; on medium it hairline-cracks amber; on safe it
  locks with a ring and a check.
- Time-based animation (spawn catch-up + exponential springs) so it holds its
  shape at low frame rates instead of crawling.
- The result screen waits for the crack to land (`min 1.45 s + settle`) so
  the verdict has a beat.
- Reduced motion and the test environment skip the canvas entirely and hand
  over as soon as the verdict arrives.

### 4. Verdict-first result (`components/ResultView.tsx`)

- New order: three-word verdict (`Don't reply.` / `Verify first.` /
  `Looks safe.` / `Can't tell yet.`) with **one** primary action, one line of
  plain explanation, score/band/confidence facts, then the receipts, then
  helplines, then feedback.
- `Simple / Expert` segmented toggle replaces showing both the simple panel
  and the evidence receipts at once. Simple = the three strongest signals in
  plain words plus "what to do now". Expert = receipts with weights,
  snippets and sources, module bars, entities, OCR text and privacy detail.
- The disclaimer and the "score is not a probability" note stay permanently
  visible at the bottom — that is not a setting.
- The fraud-alert banner is gone as a block: its content is now the verdict
  itself plus the helplines, so the same warning appears once, not twice.

### 5. Shareable verdict card (`components/ShareCard.tsx`)

- 1080 × 1350 PNG generated client-side on a canvas: verdict, score, top
  three signals with points, buddy face, helpline line, timestamp.
- `navigator.share` with a `File` where supported, PNG download everywhere
  else. No server round-trip, no upload.

### 6. Onboarding (`components/Onboarding.tsx`)

- Age and gender are gone. Name + "Who are you protecting? — Just me / Me
  and my parents". The choice changes the copy and adds a "send this to your
  parents" prompt on risky results.
- Stored profiles are migrated: an old `{name, age, gender}` record loads as
  `{name, protects: "me"}`.
- The mascot no longer has a gender; it is a single neutral guardian.

### 7. Everything else

- Scan view: hero + buddy + facts on the left, detector on the right; sample
  prompts ("OTP + fee", "KYC link", "A normal message") fill the box in one
  click, including a safe example so the tool is not only about fear.
- History: score orb, band/category tags, inline delete confirm, retention
  copy.
- Header/footer: compact nav, engine status, theme and language toggles,
  profile with "protecting me / protecting my parents", helpline links.
- Mobile: single-column rhythm, icon-sized header, buddy above the card,
  segmented toggle full width, helplines in a 2×2 grid.

## Tests

`frontend` suite: 23 passing (was 21). Two tests were added for the new
contracts (onboarding fields, verdict-first heading) and one existing test
now opens the Expert tab before asserting on evidence snippets — the receipts
genuinely moved behind that toggle, which is the one intentional change to
the UI contract. Nothing was weakened to hide a break.

## Numbers

| Item | Value |
| --- | --- |
| Initial JS (gzip) | 81.2 kB |
| CSS (gzip) | 9.1 kB |
| Lazy 3D chunk (gzip) | 224 kB (loaded only after first paint, on WebGL devices) |
| Buddy scene | ~4 k triangles, 3 lights, no shadows, DPR ≤ 1.5 |
| Frame rate, 390 × 844 @2×, headless Chrome (software GL), 4× CPU throttle | 52.7 fps scan / 43.3 fps result, p50 16.7 ms |

The throttle run is deliberately harsh (SwiftShader software rendering);
a real mid-range phone has a GPU for the same scene.

## Files

New: `src/components/{Buddy,BuddyScene,Onboarding,ScanView,ResultView,HistoryView,ScanSpectacle,ShareCard}.tsx`,
`src/lib/i18n.ts`, `src/styles/app.css`.
Rewritten: `src/App.tsx` (shell, state, routing).
Removed: `src/styles.css` (replaced by `src/styles/app.css`).
Dependencies added: `three`, `@react-three/fiber`, `@react-three/drei`.

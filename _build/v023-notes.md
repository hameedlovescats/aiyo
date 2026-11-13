# v023 - 12 Nov 2026 - Welcome screens and one highlighted header link

## App: first-run welcome (/app/#/welcome)
- The first time someone opens the app (from "Open the app", the home screen or a link), they see 4 short screens:
  1. aiyo! - Public problems, made public. There's a language switch (EN, සිං, த) at the top.
  2. Everyone sees it: the team checks it and posts it until it's fixed, and never posts who complained.
  3. Know what to do: 104 guides that work offline.
  4. Make it yours, with three choices:
     - Continue with Google (only once Google is switched on)
     - Sign in with email
     - Continue as guest
- Skip jumps to the last screen. On phones you can swipe left or right; the back arrow goes to the previous screen.
- After choosing:
  - phone in a browser: the install page
  - installed app or computer: Home
  - Sign in with email goes to the sign-in screen first, then on to the same place.
- Shown once. People who already used the app (complaints sent, or the install page skipped) never see it.
- If sign-in is switched off, the last screen only says "Get started".
- Wording in English, Sinhala and Tamil (first draft for Sinhala and Tamil, like the rest).

## Website header
- Guides is a plain link again, like The story / Why nothing changes / How it works. It's underlined when you're on Guides.
- "Open the app" is the only special link: amber outline with a soft glow and an arrow, filled amber on hover.
- Phone menu:
  - Guides has no arrow.
  - "Open the app →" sits in amber above Send a complaint, on every page.
- Footer: "Get the app" became "Open the app".
- Stylesheet stamped 023; guide pages rebuilt with --ver 023.

## Tests
- Cloud browser: 8 steps, all passed:
  - welcome on first open, Next, swipe and Skip
  - the three choices
  - guest goes to the install page on a phone browser
  - not shown again
  - Sinhala
  - sign in from the welcome
  - desktop guest goes to Home
- Live: node D:\AIYO\_build\test_v023_live.js passed (welcome, guest to Home, not shown again, one highlighted header link, no errors).

Patch: _build\v023.py (pages) plus the app files. Backups: _build\backup-v023.

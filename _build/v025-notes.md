# v025 notes (13 Nov 2026): header, floating complaint button, Privacy/Terms specimen

## What changed
- **Header (all 108 pages):** the "Send a complaint" button is gone. "Open the app" sits in its place as the one highlighted action. The phone menu has one button, "Open the app".
- **Floating button (`site\fab.js`):** a small dark circle (56px, 52px on phones) with the "!" from the logo, bottom right on every website page. Every 7 seconds a current runs round the ring and the "!" flickers.
  - It hides where it would cover something: the home page's opening screen, the full form, the footer, the open phone menu, and (on phones) while the cookie notice is showing.
  - Tapping it opens the "complaint slip": What happened, Where, an optional photo/contact section, the "true" tick, the bot check and Send. It posts to the same `/api/complaint` as the full form. On a guide page it also sends the guide number.
  - After sending: a green RECEIVED stamp with the reference, and "Send another".
  - Two links at the bottom: Find the right office, Follow a complaint.
- **Privacy and Terms (`site\legal.js`, screens 1180px and wider):** the empty side now holds a specimen that changes as you read.
  - Privacy: one made-up complaint file. The photo's GPS is struck out, a CHECKED stamp lands, the public lines are tagged, the phone number is blacked out and later stamped DELETED, and so on, one step per section.
  - Terms: "The deal" on one sheet, two columns (You / aiyo). Each line is ticked as its section is read. Ends with a NO SMALL PRINT stamp.
  - Without scripts or motion it shows the finished state. Hidden on phones.
- **Cookie notice:** its Privacy link now goes to the cookies paragraph. On the Privacy page it used to reload the same page, which looked like a dead link.
- **Deploy builder:** `fab.js` and `legal.js` are included and cached.

## First design, changed the same day
The first floating button was an 88px amber stamp with rotating text, and the form had a solid amber top strip. Hameed's feedback: too big, too bright on phones, and it covered links. Replaced with the small dark button and a compact, darker form.

## Files
- New: `site\fab.js`, `site\legal.js`, `_build\v025.py`, `_build\v025-styles.css`, `_build\test_v025.js`, `_build\git_stage_check.py`
- Patched (originals in `_build\backup-v025`): the four main pages, 104 guide pages, `guide_template.html`, `styles.css`, `consent.js`, `make_deploy.py`

## Tests
- `test_v025.js`: 27 checks locally, 23 on the live site (the live run sends nothing). All passed.
- `leak_check.py` clean.
- `test_v024_live.js` now reports "blocked" notices that come from inside Cloudflare's bot-check frame and from Meta's pixel refusing the test browser. They are not this site's rules and real visitors don't trigger them.

## GitHub
- The project folder is linked to `github.com/hameedlovescats/aiyo` (private). v024 was uploaded on 13 Nov before this work, then v025.
- Not uploaded: `_chat`, `deploy`, `deploy.zip`, backups, screenshots, `social`.

## Open
- Brevo: paused by Hameed. Supabase SMTP form is filled but not saved; needs his SMTP key.
- App feature ideas were listed for Hameed, none built.

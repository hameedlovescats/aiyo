# v034 - 2026-11-14: Download section, app logo goes back to the website

## Website
- New "Download" item in the menus of every page (index, about, guides, every guide page, privacy, terms, corrections, phone menu)
  and the guide template, after Guides. Links to index.html#download.
- New section "Put aiyo! on your phone" between Guides and the complaint form: Android steps (Chrome menu ⋮ → Install app /
  Add to Home screen → Install; Samsung Internet ≡), iPhone and iPad steps (Safari Share → Add to Home Screen → Add; tip about
  in-app browsers of Facebook/Instagram/WhatsApp), a QR code for computers (opens https://aiyo-lk.pages.dev/app/#/install,
  made with segno, inline SVG), and a button "Open the app and install it".
- On a phone the visitor's own card is marked "Your phone" and on an iPhone the iPhone steps come first (small script at the end
  of site/app.js). The QR code is hidden on phones.
- If the site moves to its own domain, update the address in the steps and remake the QR code.

## App
- The aiyo! logo (side bar on a computer, the word at the top of Home on a phone) now opens the website (/) instead of the
  app's Home. Home in the tab bar / side bar still goes to the app's Home. Label: "aiyo! website" (en/si/ta).
- Versions: app 034, service worker aiyo-app-034.

## Tests
- _build/test022/ui034.js: 28 checks (menus at 1360 and 1000 px, header fits, Download scrolls, QR on computers only, Android
  and iPhone marking and order, no sideways scroll, phone menu, app logo to website, tab bar Home unchanged). Screenshots shots034/.
- api033 and ui033 re-run: passed.

## v035 (same day): Download gets its own page
- Hameed: "dont mix up downloads with others give it its own page". The section moved out of the home page into
  site/download.html (address /download), with its own title, description and HowTo structured data. Every menu's
  "Download" now opens that page (marked as the current page there). make_deploy.py ships it and adds it to the sitemap.
- ui034.js updated (home page has no download section, Download opens its own page, menu shows it as current).

# v011: coming back to the home page always shows a finished, usable page.
#  - arriving with a #section link (e.g. from the Guides menu) opens at that section with every scroll animation in step
#  - the browser's Back button (page restored from memory) lifts any stuck fade and finishes the opening animation
# Usage: python v011_return.py <path to app.js>. Each edit must match exactly once.
import sys
p = sys.argv[1]
t = open(p, encoding='utf-8', newline='').read()
def swap(old, new, label):
    global t
    assert t.count(old) == 1, 'not found once: ' + label
    t = t.replace(old, new)
assert 'landOnHash' not in t, 'already patched'
swap("  let curtain = null, jumping = false;\n  function jumpTo(target, toTop) {",
     "  let curtain = null, jumping = false, introTl = null;\n  function jumpTo(target, toTop, instant) {", 'jumpTo signature')
swap("    if (!ANIM || !hasGsap) { go(); return; }", "    if (instant || !ANIM || !hasGsap) { go(); return; }", 'jumpTo instant')
swap("      const intro = gsap.timeline({ delay: .15 });\n", "      const intro = gsap.timeline({ delay: .15 });\n      introTl = intro;\n", 'intro handle')
swap("    ScrollTrigger.sort();\n    ScrollTrigger.refresh();\n  }\n", "    ScrollTrigger.sort();\n    ScrollTrigger.refresh();\n    landOnHash();\n  }\n", 'scenes end')
swap("  const hdr = $('[data-hdr]');\n", """  // Arriving from another page with a #section link (e.g. the menu on the Guides page): the browser jumps
  // before the scroll scenes exist, which left the story half-played over an empty hero. Open at the
  // section instead, with every scene already in step with where the page is.
  function landOnHash() {
    const h = location.hash;
    if (!h || h.length < 2 || h === '#top') return;
    let t = null;
    try { t = $(h); } catch (e) { return; }
    if (!t) return;
    if (introTl) introTl.progress(1);
    jumpTo(t, false, true);
  }
  // Back button: the page comes back from the browser's memory exactly as it was left. Make sure no
  // fade is stuck on and every scene matches the scroll position.
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    if (curtain) curtain.classList.remove('on');
    jumping = false;
    root.classList.remove('loading');
    if (introTl) introTl.progress(1);
    if (window.ScrollTrigger) {
      ScrollTrigger.refresh();
      ScrollTrigger.getAll().forEach((st) => { const tw = st.getTween && st.getTween(); if (tw) tw.progress(1); });
    }
    maps.forEach((m) => m.draw(performance.now()));
    floodDraw();
  });

  const hdr = $('[data-hdr]');
""", 'insert helpers')
open(p, 'w', encoding='utf-8', newline='').write(t)
print('patched', p)

# v007 update for D:\AIYO\site: instant menu jumps + guide cards that cover more than "how long".
# Run from D:\AIYO\site:  python D:\AIYO\_build\v007.py
def rd(p): return open(p, encoding='utf-8', newline='').read()
def wr(p, s): open(p, 'w', encoding='utf-8', newline='').write(s)

p='app.js'; s=rd(p)
old=s[s.index("  document.addEventListener('click', (e) => {\n    const a = e.target.closest('a[href^=\"#\"]');"):s.index("  const hdr = $('[data-hdr]');")]
new='''  // Menu links and buttons jump straight to a section. They never scroll through the animated
  // scenes: a quick fade covers the page, the page jumps, every scroll animation snaps to its
  // finished state for that spot, and the fade lifts. Short hops with no scene in between still glide.
  let curtain = null, jumping = false;
  function jumpTo(target, toTop) {
    const sec = toTop ? null : (target.closest('section') || target);
    const yOf = () => (toTop ? 0 : Math.round(sec.getBoundingClientRect().top + window.scrollY));
    const settle = () => {
      if (window.ScrollTrigger) {
        ScrollTrigger.update();
        ScrollTrigger.getAll().forEach((st) => { const tw = st.getTween && st.getTween(); if (tw) tw.progress(1); });
      }
      maps.forEach((m) => m.draw(performance.now()));
      floodDraw();
    };
    const go = () => {
      const y = yOf();
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
      settle();
    };
    if (!ANIM || !hasGsap) { go(); return; }
    const y0 = window.scrollY, y1 = yOf();
    const crossesScene = ScrollTrigger.getAll().some((st) => st.pin && Math.max(st.start, Math.min(y0, y1)) < Math.min(st.end, Math.max(y0, y1)));
    if (!crossesScene && lenis) { lenis.scrollTo(y1, { duration: 1, force: true }); return; }
    if (jumping) return;
    jumping = true;
    if (!curtain) {
      curtain = document.createElement('div');
      curtain.className = 'curtain';
      curtain.setAttribute('aria-hidden', 'true');
      document.body.appendChild(curtain);
    }
    curtain.classList.add('on');
    setTimeout(() => {
      go();
      requestAnimationFrame(() => requestAnimationFrame(() => { settle(); curtain.classList.remove('on'); jumping = false; }));
    }, 190);
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    const target = id === '#top' ? document.body : $(id);
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    jumpTo(target, id === '#top');
    if (target.tabIndex < 0 && id !== '#top') { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
  });

'''
s=s.replace(old,new)
s=s.replace('/* aiyo! — v005 "The story" (smooth on slower machines) */','/* aiyo! — v007 "The story" */')
wr(p,s)

c=rd('styles.css')
c+='''
/* v007: menu jumps fade through instead of scrolling through every scene */
.curtain { position: fixed; inset: 0; z-index: 90; background: var(--night); opacity: 0; pointer-events: none; transition: opacity .18s ease; }
.curtain.on { opacity: 1; }
'''
wr('styles.css',c)

# ---- guides: not only "how long"
h=rd('index.html')
def rep(a,b,n=1):
    global h
    assert h.count(a)==n,(h.count(a),a[:60]); h=h.replace(a,b)
rep("<p>Short guides to the offices everyone ends up at: what the official rule says, and what people say really happened. If yours took longer, that’s a complaint.</p>",
    "<p>Short guides to the offices everyone ends up at: what to bring, where to go, what it costs and how long it should take. Next to each rule, what people say really happened. If your visit went differently, that’s a complaint.</p>")
rep('<div class="tk-row"><span>The rule</span><canvas data-led="token" data-text="1 VISIT" data-color="amber" aria-hidden="true"></canvas><b class="sr-only">1 visit</b></div>',
    '<div class="tk-row"><span>You should need</span><canvas data-led="token" data-text="3 PAPERS" data-color="amber" aria-hidden="true"></canvas><b class="sr-only">3 documents</b></div>')
rep('<div class="tk-row"><span>People say</span><canvas data-led="token" data-text="4 WEEKS" data-color="red" aria-hidden="true"></canvas><b class="sr-only">4 weeks</b></div>',
    '<div class="tk-row"><span>People were asked for</span><canvas data-led="token" data-text="6 PAPERS" data-color="red" aria-hidden="true"></canvas><b class="sr-only">6 documents</b></div>')
rep('<div class="tk-row"><span>The rule</span><canvas data-led="token" data-text="2 WEEKS" data-color="amber" aria-hidden="true"></canvas><b class="sr-only">2 weeks</b></div>',
    '<div class="tk-row"><span>Should take</span><canvas data-led="token" data-text="1 VISIT" data-color="amber" aria-hidden="true"></canvas><b class="sr-only">1 visit</b></div>')
rep('<div class="tk-row"><span>People say</span><canvas data-led="token" data-text="2 MONTHS" data-color="red" aria-hidden="true"></canvas><b class="sr-only">2 months</b></div>',
    '<div class="tk-row"><span>People made</span><canvas data-led="token" data-text="3 VISITS" data-color="red" aria-hidden="true"></canvas><b class="sr-only">3 visits</b></div>')
rep('<span>The rule</span>','<span>Should take</span>',2)
rep('<span>People say</span>','<span>People say it took</span>',2)
rep('<a href="#send">Took longer? Tell us</a>','<a href="#send">Different for you? Tell us</a>',3)
wr('index.html',h)

G=[
 ('docs','Copy of a birth certificate','Divisional Secretariat','Should take','1 HOUR','1 hour','People say it took','3 DAYS','3 days','red'),
 ('licences','Driving licence renewal','Department of Motor Traffic','Should take','1 DAY','1 day','People say it took','1 DAY','1 day','green'),
 ('docs','Replacing a lost NIC','Department for Registration of Persons','You should need','3 PAPERS','3 documents','People were asked for','6 PAPERS','6 documents','red'),
 ('police','Police report for work','Police station','Should take','1 VISIT','1 visit','People made','3 VISITS','3 visits','red'),
 ('docs','Income certificate','Grama Niladhari and Divisional Secretariat','Should take','1 DAY','1 day','People say it took','1 DAY','1 day','green'),
 ('council','Missed garbage collection','Local council','Should take','NEXT DAY','next day','People say it took','10 DAYS','10 days','red'),
 ('council','Street light repair','Local council','Should take','3 DAYS','3 days','People say it took','1 MONTH','1 month','red'),
 ('utilities','New water connection','National Water Supply and Drainage Board','Should cost','RS 18,000','18,000 rupees','People paid','RS 26,000','26,000 rupees','red'),
 ('utilities','Electricity bill dispute','CEB or LECO','Should take','1 WEEK','1 week','People say it took','3 WEEKS','3 weeks','red'),
 ('council','Building plan approval','Local council','You should need','5 PAPERS','5 documents','People were asked for','9 PAPERS','9 documents','red'),
]
cards=[]
for cat,name,office,l1,t1,s1,l2,t2,s2,col in G:
    ok=col=='green'
    foot='<p class="tk-ok">Matches the rule</p>' if ok else '<a href="index.html#send">Different for you? Tell us</a>'
    cards.append(f'''    <article class="token gcard{' token-ok' if ok else ''}" data-cat="{cat}">
      <p class="g-office">{office}</p>
      <h2>{name}</h2>
      <div class="tk-row"><span>{l1}</span><canvas data-led="token" data-text="{t1}" data-color="amber" aria-hidden="true"></canvas><b class="sr-only">{s1}</b></div>
      <div class="tk-row"><span>{l2}</span><canvas data-led="token" data-text="{t2}" data-color="{col}" aria-hidden="true"></canvas><b class="sr-only">{s2}</b></div>
      {foot}
    </article>''')
g=rd('guides.html')
a=g.index('  <div class="tokens gcards" data-guides>\n')+len('  <div class="tokens gcards" data-guides>\n'); b=g.index('  </div>\n  <p class="g-empty"')
g=g[:a]+'\n'.join(cards)+'\n'+g[b:]
x="<p>What the official rule says, and what people say really happened. If an office takes longer than its own rule, that’s a complaint. When an office gets it right, we say that too.</p>"
assert x in g
g=g.replace(x,"<p>What to bring, where to go, what it costs and how long it should take. Next to each official rule, what people say really happened. If your visit went differently, that’s a complaint. When an office gets it right, we say that too.</p>")
x="<span><b>Took longer than the rule?</b>"
assert x in g; g=g.replace(x,"<span><b>Didn’t go the way the rule says?</b>")
x='content="Before you go to a government office in Sri Lanka: what the rule says, and what people say really happened."'
assert x in g; g=g.replace(x,'content="Before you go to a government office in Sri Lanka: what to bring, what it costs, how long it should take, and what people say really happened."')
wr('guides.html',g)
print('v007 applied')

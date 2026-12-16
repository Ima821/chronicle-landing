/* Chronicle landing page. No dependencies. */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = (ms) => new Promise((r) => setTimeout(r, RM ? 0 : ms));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const KIND = { done: 'Completed work', outc: 'Outcome', recog: 'Recognition', feed: 'Feedback' };
  const inView = (el, fn, threshold = 0.25) => new IntersectionObserver((es) => es.forEach((e) => fn(e.isIntersecting)), { threshold }).observe(el);

  // ---------- nav ----------
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 20);
  // phones: the list menu opens a sheet under the bar
  const menu = $('.nav__menu', nav), sheet = $('#navSheet');
  if (menu && sheet) {
    const open = (on) => { menu.setAttribute('aria-expanded', on); sheet.hidden = !on; nav.classList.toggle('is-open', on); };
    menu.addEventListener('click', () => open(sheet.hidden));
    sheet.addEventListener('click', (e) => { if (e.target.closest('a')) open(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') open(false); });
    addEventListener('resize', () => { if (innerWidth > 760) open(false); });
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // the email forms ([data-join]) are handled by beta.js, shared with the beta and sign-in pages
  window.__chronicleNav = true;

  // ---------- hero: a year of work, saved as it happens ----------
  (() => {
    const SRC = $$('.m', $('#moments').content);
    const M = SRC.map((m) => ({ el: m, f: +m.dataset.f, t: m.dataset.t, d: m.dataset.d, title: m.dataset.title, ev: m.dataset.ev }));
    const stage = $('#yr'), pop = $('#yrPop'), track = $('#yrTrack'), fill = $('#yrFill'), headEl = $('#yrHead'), list = $('#yrList'), count = $('#yrCount');
    const months = $$('.yr__months span', stage);
    const marks = M.map((m) => { const i = document.createElement('i'); i.dataset.t = m.t; i.style.left = m.f * 100 + '%'; $('#yrMarks').append(i); return i; });

    const moment = (k) => {
      const m = M[k].el.cloneNode(true);
      m.insertAdjacentHTML('afterbegin', '<span class="saving"><img src="assets/chronicle-icon.png" width="16" height="16" alt=""><svg><use href="#i-check"/></svg><span>Saving to Chronicle…</span></span>');
      return m;
    };
    const markSaved = (m) => { m.classList.add('is-saving', 'is-saved'); $('.saving > span', m).textContent = 'Saved to Chronicle'; };
    const entry = (k) => {
      const o = M[k], e = document.createElement('div'); e.className = 'k'; e.dataset.t = o.t;
      e.innerHTML = `<span class="chip" data-t="${o.t}">${KIND[o.t]}</span><p class="k__t">${o.title}</p><span class="k__r"><span>${o.d}</span><span class="ev"><svg><use href="#i-clip"/></svg>${o.ev}</span></span>`;
      return e;
    };
    const file = $('.file', stage);
    // change the list, then ease the card from its old height to its new one
    const grow = (change) => {
      const from = file.offsetHeight; change();
      if (RM) return;
      file.style.height = 'auto'; const to = file.offsetHeight; file.style.height = from + 'px';
      file.offsetHeight; file.style.height = to + 'px';
      clearTimeout(file._t); file._t = setTimeout(() => { file.style.height = ''; }, 650);
    };
    const empty = () => { list.innerHTML = '<p class="file__empty">Nothing saved yet this year.</p>'; };
    const place = (m, f) => { const w = track.clientWidth, cw = m.offsetWidth; m.style.left = clamp(f * w - cw / 2, 0, w - cw) + 'px'; };
    const show = (k) => { pop.innerHTML = ''; const m = moment(k); m.classList.add('is-new'); pop.append(m); place(m, M[k].f); return m; };

    let t = 0, next = 0, busy = false, auto = true, visible = false, holdUntil = 0, idle;
    const render = () => {
      fill.style.width = headEl.style.left = t * 100 + '%';
      months.forEach((s, i) => s.classList.toggle('on', i / 12 <= t));
      marks.forEach((i, k) => i.classList.toggle('on', k < next));
      count.textContent = next;
    };
    // fly a copy of the moment down into its new place in the brag file
    const fly = (from, to) => new Promise((res) => {
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
      if (RM || !a.width) return res();
      const g = from.cloneNode(true); g.classList.add('ghost-fly'); g.classList.remove('is-saved', 'is-saving');
      Object.assign(g.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px' }); document.body.append(g);
      g.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.55)`, opacity: 0 }],
        { duration: 520, easing: 'cubic-bezier(.5,0,.2,1)' }).onfinish = () => { g.remove(); res(); };
    });
    const save = async (k) => {
      busy = true;
      const m = show(k);
      await wait(380); m.classList.add('is-saving');
      await wait(560); markSaved(m);
      await wait(300);
      const e = entry(k); e.style.visibility = 'hidden';
      grow(() => { if (k === 0) list.innerHTML = ''; list.prepend(e); });
      await fly(m, e);
      e.style.visibility = ''; e.classList.add('is-new');
      next = k + 1; render(); busy = false;
    };
    // jump straight to a point in the year (dragging)
    const jump = (nt) => {
      t = clamp(nt); next = M.filter((m) => m.f <= t).length;
      list.innerHTML = ''; if (!next) empty();
      for (let k = next - 1; k >= 0; k--) list.append(entry(k));
      if (next) { const m = show(next - 1); m.classList.remove('is-new'); markSaved(m); } else pop.innerHTML = '';
      render();
    };
    const reset = () => { t = 0; next = 0; pop.innerHTML = ''; grow(empty); render(); };

    let last = performance.now();
    const YEAR_MS = 9000;
    const frame = (now) => {
      const dt = Math.min(64, now - last); last = now;
      if (visible && auto && !busy && now > holdUntil) {
        if (next < M.length && t >= M[next].f) save(next);
        else if (t >= 1) { holdUntil = now + 3600; setTimeout(reset, 3400); }
        else { t = clamp(t + dt / YEAR_MS); render(); }
      }
      requestAnimationFrame(frame);
    };

    const scrub = (e) => { const r = track.getBoundingClientRect(); jump((e.clientX - r.left) / r.width); };
    track.addEventListener('pointerdown', (e) => { if (busy) return; auto = false; clearTimeout(idle); track.setPointerCapture(e.pointerId); scrub(e); track.onpointermove = scrub; });
    track.addEventListener('pointerup', () => { track.onpointermove = null; idle = setTimeout(() => { auto = true; }, 4000); });
    // keyboard: left and right move a month
    track.tabIndex = 0; track.setAttribute('role', 'slider'); track.setAttribute('aria-label', 'Move through the year'); track.setAttribute('aria-valuemin', 0); track.setAttribute('aria-valuemax', 12);
    track.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 / 12 : e.key === 'ArrowLeft' ? -1 / 12 : 0; if (!d || busy) return;
      e.preventDefault(); auto = false; clearTimeout(idle); jump(t + d); track.setAttribute('aria-valuenow', Math.round(t * 12)); idle = setTimeout(() => { auto = true; }, 6000);
    });

    empty(); render();
    if (RM) jump(1); else { inView(stage, (v) => { visible = v; }); requestAnimationFrame(frame); }
  })();

  // ---------- footer: the year, collecting ----------
  (() => {
    const pins = $('#yPins'), head = $('#yHead'), cnt = $('#yCount'), stage = $('#year');
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const kinds = ['done', 'outc', 'recog', 'feed'];
    const FEAT = [
      { x: 0.03, t: 'done', title: 'Completed onboarding research', ev: 'Research findings', d: 'Jan 12' },
      { x: 0.22, t: 'done', title: 'Launched the redesigned onboarding', ev: 'Release announcement', d: 'Mar 24' },
      { x: 0.27, t: 'feed', title: 'Customers found the new flow easier', ev: 'Slack conversation', d: 'Apr 8' },
      { x: 0.45, t: 'outc', title: 'Reduced support requests by 35%', ev: 'Analytics report', d: 'Jun 16' },
      { x: 0.68, t: 'recog', title: 'Client praised the final delivery', ev: 'Email', d: 'Sep 5' },
      { x: 0.86, t: 'done', title: 'Spoke at the design conference', ev: 'Slides', d: 'Nov 9' },
    ];
    const total = innerWidth < 640 ? 70 : 126, all = [];
    for (let i = 0; i < total - FEAT.length; i++) {
      const p = document.createElement('i'), x = rnd(); p.className = 'pin'; p.dataset.t = kinds[Math.floor(rnd() * 4)];
      p.style.left = x * 100 + '%'; p.style.setProperty('--h', 24 + rnd() * 150 + 'px'); pins.append(p); all.push({ x, el: p });
    }
    const card = document.createElement('div'); card.className = 'year__card'; stage.append(card);
    let hold = 0;
    const showCard = (f) => {
      card.innerHTML = `<div class="k" data-t="${f.t}"><span class="chip" data-t="${f.t}">${KIND[f.t]}</span><p class="k__t">${f.title}</p><p class="ev"><svg><use href="#i-clip"/></svg>${f.ev} attached · ${f.d}</p></div>`;
      const sr = stage.getBoundingClientRect(), pe = f.el.getBoundingClientRect(), w = card.offsetWidth;
      const g = Math.max(8, ($('.year__count') || stage).getBoundingClientRect().left - sr.left); // keep the card inside the page edges
      card.style.left = clamp(pe.left - sr.left - w / 2, g, sr.width - w - g) + 'px';
      card.style.top = Math.max(34, pe.top - sr.top - card.offsetHeight - 22) + 'px';
      card.classList.add('show');
    };
    FEAT.forEach((f, i) => {
      const p = document.createElement('i'); p.className = 'pin pin--f'; p.dataset.t = f.t; p.style.left = f.x * 100 + '%'; p.style.setProperty('--h', 190 + (i % 3) * 40 + 'px');
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${f.d}: ${f.title}`); p.append(b); pins.append(p); f.el = p; all.push({ x: f.x, el: p, f });
      const open = () => { hold = Date.now() + 4000; showCard(f); };
      b.addEventListener('mouseenter', open); b.addEventListener('focus', open); b.addEventListener('click', open);
    });
    let visible = false, t = RM ? 1 : 0, t0 = performance.now(), phase = 'run', since = 0;
    inView(stage, (v) => { visible = v; });
    const DUR = 12000;
    const frame = (now) => {
      const dt = Math.min(64, now - t0); t0 = now;
      if (visible && !RM) {
        if (phase === 'run') { t = Math.min(1, t + dt / DUR); if (t >= 1) { phase = 'hold'; since = now; } }
        else if (now - since > 6000) { phase = 'run'; t = 0; all.forEach((a) => a.el.classList.remove('on')); card.classList.remove('show'); }
      }
      head.style.left = t * 100 + '%';
      let n = 0;
      for (const a of all) if (a.x <= t) { n++; if (!a.el.classList.contains('on')) { a.el.classList.add('on'); if (a.f && Date.now() > hold) showCard(a.f); } }
      cnt.textContent = n;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  })();
  // ---------- 2 · A whole year of work: the four moments you get asked ----------
  (() => {
    const room = $('#askRoom'); if (!room) return;
    const tabsEl = $('#askTabs'), title = $('#askTitle'), rec = $('#askRec'), cap = $('#askCap'), toast = $('#askToast'), thought = $('#askThought p');
    const scenes = $$('.ask__scene', room); let at = 0;
    // everything in the moments runs at this pace; lower is quicker
    const F = .6, w = (ms) => wait(ms * F);
    // phones: the window is as tall as the moment it shows, and grows when something new arrives
    const fit = () => { room.style.setProperty('--rh', innerWidth <= 760 ? scenes[at].offsetHeight + 'px' : ''); };
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(fit); scenes.forEach((s) => ro.observe(s)); }
    addEventListener('resize', fit);
    const M = [
      { label: 'Interview', title: 'Video call · Final interview', ms: 8200 * F, cap: ['You know you’ve done something similar.', 'You just can’t remember the details.'] },
      { label: 'Performance review', title: 'Annual review · Self review', ms: 7400 * F, cap: ['You’re digging through months of messages,', 'trying to piece together your year.'] },
      { label: 'CV', title: 'CV.docx', ms: 6800 * F, cap: ['You remember improving the numbers,', 'but you no longer have access to the data.'] },
      { label: 'Portfolio', title: 'Portfolio · Draft', ms: 7200 * F, cap: ['The project was successful.', 'You just wish you’d saved the evidence.'] },
    ];
    const tabs = M.map((m, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.innerHTML = `${m.label}<i></i>`; b.addEventListener('click', () => go(i)); tabsEl.append(b); return b; });
    const type = async (el, s, me, ms = 40) => { for (const c of s) { if (!me.alive) return; el.textContent += c; await w(ms); } };
    const erase = async (el, me, ms = 18) => { while (el.textContent && me.alive) { el.textContent = el.textContent.slice(0, -1); await w(ms); } };
    const ping = (icon, t, b) => { $('#tIcon').innerHTML = icon; $('#tTitle').textContent = t; $('#tBody').textContent = b; toast.classList.add('on'); };
    const APP = (n) => `<img src="assets/${n}.png" alt="">`;

    // the call's recording clock keeps running
    let secs = 24 * 60 + 13; setInterval(() => { secs++; $('span', rec).textContent = `00:${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`; }, 1000);

    const play = [
      async (me) => { // interview
        const sub = $('#aSub'), who = $('#aWho'), them = $('#aThem'), you = $('#aYou');
        const say = async (p, line, ms) => { (p === them ? you : them).classList.remove('talk'); p.classList.add('talk'); who.textContent = p === them ? 'Hannah' : 'You'; sub.textContent = ''; await type(sub, line, me, ms); p.classList.remove('talk'); };
        sub.textContent = ''; you.classList.remove('quiet');
        await say(them, 'Tell me about a time you made a significant impact.', 30); await w(450);
        await say(you, 'Um… there was this one project…', 55); you.classList.add('quiet'); await w(800);
        await say(them, 'What was the result?', 34); await w(400);
        await say(you, 'I’d… have to check.', 70); await w(700);
      },
      async (me) => { // performance review
        const a = $('#rArea'), n = $('#rChars'); a.textContent = '';
        const t = async (s) => { await type(a, s, me, 55); n.textContent = `${a.textContent.length} / 2,000`; await w(500); await erase(a, me); n.textContent = '0 / 2,000'; };
        await w(300); await t('This year I led');
        ping(APP('Slack'), 'Maya · Slack', 'Reminder: self reviews are due Friday. Can’t wait to read yours!'); await w(900);
        await t('In Q1 I…'); await w(900);
      },
      async (me) => { // cv
        const n = $('#cNum'); n.textContent = ''; await w(400);
        for (const s of ['18', '30']) { await type(n, s, me, 120); await w(450); await erase(n, me, 90); }
        ping('<svg style="color:var(--t-outc)"><use href="#i-chart"/></svg>', 'Analytics', 'You no longer have access to this workspace.'); await w(1500);
      },
      async (me) => { // portfolio
        const l = $('#pLink'), c = $('#pCur'), pick = $('#pPick'), q = $('#pQ'), list = $('#pList'), none = $('#pNone');
        pick.classList.remove('on'); list.classList.remove('gone'); none.classList.remove('on'); q.textContent = '';
        c.style.transition = 'none'; c.style.left = '72%'; c.style.top = '78%'; c.offsetWidth; c.style.transition = '';
        await w(300); c.style.left = (l.offsetLeft + 70) + 'px'; c.style.top = (l.offsetTop + 22) + 'px'; await w(950); if (!me.alive) return;
        c.classList.add('click'); l.classList.add('press'); await w(160); c.classList.remove('click'); l.classList.remove('press');
        c.style.opacity = 0; pick.classList.add('on'); await w(500);
        await type(q, 'onboarding results', me, 60); if (!me.alive) return;
        list.classList.add('gone'); await w(250); none.classList.add('on'); await w(1700); c.style.opacity = '';
      },
    ];

    let run = { alive: false }, prev = -1;
    const go = async (i) => {
      run.alive = false; const me = run = { alive: true }; at = i;
      while (me.alive) {
        toast.classList.remove('on'); room.classList.remove('think');
        tabsEl.scrollTo({ left: tabs[at].offsetLeft - tabsEl.offsetLeft - 6, behavior: 'smooth' });
        tabs.forEach((b, j) => { b.classList.toggle('on', j === at); b.setAttribute('aria-selected', j === at); const bar = $('i', b); bar.style.transition = 'none'; bar.style.transform = 'scaleX(0)'; });
        scenes.forEach((s, j) => { s.classList.toggle('on', j === at); s.classList.toggle('out', j === prev && j !== at); });
        fit(); prev = at; title.textContent = M[at].title; rec.style.opacity = at === 0 ? 1 : 0;
        thought.innerHTML = `${M[at].cap[0]} <span class="serif">${M[at].cap[1]}</span>`; cap.textContent = M[at].cap.join(' ');
        const bar = $('i', tabs[at]); bar.offsetWidth; bar.style.transition = `transform ${M[at].ms}ms linear`; bar.style.transform = 'scaleX(1)';
        const t0 = performance.now();
        await play[at](me); if (!me.alive) return;
        room.classList.add('think'); await w(2300); if (!me.alive) return;
        await wait(Math.max(0, M[at].ms - (performance.now() - t0)));
        at = (at + 1) % M.length;
      }
    };
    inView(room, (on) => { if (on) go(at); else run.alive = false; }, 0.3);
  })();
  // ---------- 3 · How it works: drag between the same Friday, without and with Chronicle ----------
  (() => {
    const cmp = $('#frCmp'); if (!cmp) return;
    const pings = $('#frPings'), seg = $$('.fr__seg button');
    let dragging = false, swept = false, v = 58, touched = false, chain = 0;
    const set = (x) => { v = clamp(x, 0, 100); cmp.style.setProperty('--x', v + '%'); cmp.style.setProperty('--xn', v); cmp.setAttribute('aria-valuenow', Math.round(100 - v)); if (cmp.__fit) cmp.__fit(); seg.forEach((b) => b.classList.toggle('on', (+b.dataset.x > 50) === (v > 50))); };
    const at = (e) => { const r = cmp.getBoundingClientRect(); set(clamp(((e.clientX - r.left) / r.width) * 100, 3, 97)); };
    const mobile = () => innerWidth <= 760;
    let x0 = 0, v0 = 0, armed = false;
    cmp.addEventListener('pointerdown', (e) => { cmp.classList.remove('glide');
      if (mobile()) { armed = true; x0 = e.clientX; v0 = v; return; } // phones: a sideways drag moves the line; a scroll never does
      dragging = true; cmp.setPointerCapture(e.pointerId); at(e); });
    cmp.addEventListener('pointermove', (e) => {
      if (armed && !dragging && Math.abs(e.clientX - x0) > 8) { dragging = true; cmp.setPointerCapture(e.pointerId); }
      if (!dragging) return;
      if (mobile()) set(clamp(v0 + ((e.clientX - x0) / cmp.offsetWidth) * 100, 0, 100)); else at(e); });
    const stop = () => { dragging = false; armed = false; };
    const snap = () => { if (mobile() && dragging) { cmp.classList.add('glide'); set(v > 50 ? 100 : 0); } };
    cmp.addEventListener('pointerup', () => { snap(); stop(); }); cmp.addEventListener('pointercancel', stop);
    cmp.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') set(v - 5); if (e.key === 'ArrowRight') set(v + 5); });
    seg.forEach((b) => b.addEventListener('click', () => { touched = true; cmp.classList.add('glide'); set(+b.dataset.x); }));
    cmp.addEventListener('pointerdown', () => { if (mobile()) touched = true; });
    if (mobile()) set(100);
    // the brag file shows as many whole entries as fit: no scrolling inside the card
    const list = $('#frList'); if (list) { const es = $$('.fr__e', list);
      const star = $('.fr__star', cmp), fileEl = $('.fr__file', cmp);
      const fit = () => { es.forEach((e) => { e.hidden = false; });
        // phones: the card grows to fit its content; larger screens: whole entries that fit the fixed stage
        if (mobile()) { const xn = parseFloat(cmp.style.getPropertyValue('--xn')); cmp.style.height = (xn > 50 ? star.getBoundingClientRect().bottom - cmp.getBoundingClientRect().top + 16 : fileEl.offsetTop + fileEl.offsetHeight + 16) + 'px'; return; }
        cmp.style.height = ''; for (let i = es.length - 1; i > 0 && list.scrollHeight > list.clientHeight + 1; i--) es[i].hidden = true; };
      cmp.__fit = fit; addEventListener('resize', fit); if ('ResizeObserver' in window) new ResizeObserver(fit).observe(list); fit(); }

    // the nagging keeps arriving on the Without side
    const P = [
      { i: '<span class="pi">FRI<br>5:30</span>', t: 'Update brag doc', b: () => `Snoozed ${snooze++} times` },
      { i: '<img src="assets/Slack.png" alt="">', t: 'Maya · Slack', b: () => 'Can you send me your wins before our 1:1?' },
      { i: '<span class="pi">HR</span>', t: 'Self review', b: () => 'Due Friday. 0 of 4 questions answered.' },
    ];
    let snooze = 6, run = { alive: false };
    const nag = async () => {
      run.alive = false; const me = run = { alive: true };
      while (me.alive) {
        pings.innerHTML = '';
        for (const p of P) { if (!me.alive) return;
          const n = document.createElement('div'); n.className = 'fr__ping'; n.innerHTML = `${p.i}<p><b>${p.t}</b>${p.b()}</p>`; pings.prepend(n);
          [...pings.children].forEach((c, d) => { c.dataset.d = d; if (d > 0) c.style.animation = 'none'; }); await wait(2000); }
        await wait(2600);
      }
    };
    inView(cmp, (on) => {
      if (!on) { run.alive = false; return; }
      run = { alive: true };
      // one slow sweep the first time, so both sides are seen
      if (RM) return; if (swept && !mobile()) return; if (swept && touched) return; swept = true;
      if (mobile()) { // phones: the line rests in the middle and nudges left and right every few seconds until touched
        const id = ++chain; const flip = () => { if (touched || dragging || id !== chain || !run.alive) return; cmp.classList.add('glide'); set(v > 50 ? 0 : 100); setTimeout(flip, 3600); };
        setTimeout(flip, 1600); return; }
      const t0 = performance.now();
      const step = (now) => { if (dragging) return; const k = clamp((now - t0) / 3400); set(58 + 30 * Math.sin(k * Math.PI * 2) * (1 - k)); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, 0.35);
  })();
  // ---------- 4 · Save what good work looks like for you: pick a kind (or let it cycle) ----------
  (() => {
    const list = $('#svList'); if (!list) return;
    const btns = $$('button', list), stage = $('#svStage'), ent = $('#svEnt'), mos = $$('.sv-mo', stage);
    let shown = 0; const fit = () => { stage.style.setProperty('--sh', mos[shown].offsetHeight + 44 + 'px'); };
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(fit); mos.forEach((m) => ro.observe(m)); }
    addEventListener('resize', fit);
    const E = [['Shipped the website launch, all 12 tasks complete', 'Linear project · Jul 18'], ['Grew article reads by 84% in 30 days', 'Analytics report · Apr 28'],
      ['Client praised the final delivery', 'Email from Hannah Osei · Feb 14'], ['Users said the new flow is much easier', 'Slack message from Elif · Oct 21']];
    const count = (el, to, ms = 1100) => { const t0 = performance.now(); const f = (t) => { const k = Math.min(1, (t - t0) / ms); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + '%'; if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
    const play = [
      async (r, me) => { const t = $$('.sv-tick:not(.pre)', r); t.forEach((x) => x.classList.remove('on')); const st = $('.sv-pill', r); st.textContent = 'In progress';
        const bar = $('#svBar'), cnt = $('#svCount'); let n = 8; const upd = () => { bar.style.setProperty('--p', (n / 12 * 100) + '%'); cnt.textContent = n + ' of 12'; }; upd();
        for (const x of t) { if (!me.alive) return; await wait(380); x.classList.add('on'); n++; upd(); } await wait(300); st.textContent = 'Done'; },
      async (r) => { const sp = $('.sv-spark', r), b = $('[data-n]', r); sp.classList.remove('on'); b.textContent = '0%'; await wait(100); sp.classList.add('on'); if (RM) b.textContent = '84%'; else count(b, 84); await wait(1300); },
      async (r) => { const h = $('.sv-hl', r); h.classList.remove('on'); await wait(500); h.classList.add('on'); await wait(800); },
      async (r) => { const h = $('.sv-hl', r); h.classList.remove('on'); await wait(500); h.classList.add('on'); await wait(800); },
    ];
    let i = 0, run = { alive: false }, timer;
    const show = async (n, auto) => { run.alive = false; const me = run = { alive: true }; i = n; clearTimeout(timer);
      btns.forEach((b) => { b.classList.remove('on'); b.style.setProperty('--d', auto ? '5.2s' : '0s'); }); void btns[n].offsetWidth; btns[n].classList.add('on');
      mos.forEach((m, j) => m.classList.toggle('on', j === n)); shown = n; fit(); ent.classList.remove('on'); $('#svT').textContent = E[n][0]; $('#svE').textContent = E[n][1];
      await wait(300); await play[n](mos[n], me); if (!me.alive) return; await wait(200); ent.classList.add('on');
      if (auto) timer = setTimeout(() => show((n + 1) % 4, true), RM ? 6000 : 2600); };
    btns.forEach((b, j) => b.addEventListener('click', () => show(j, false)));
    inView($('.sv-panel'), (on) => { if (on) show(i, true); else { run.alive = false; clearTimeout(timer); } }, 0.3);
  })();
  // ---------- 5 · Privacy: each picture plays once, one after another ----------
  (() => {
    const figs = $$('#pvGrid .pv__f'); if (!figs.length) return; let done = false;
    inView($('#pvGrid'), async (on) => { if (!on || done) return; done = true; for (const f of figs) { f.classList.add('on'); await wait(450); } }, 0.35);
  })();
  // ---------- scroll reveal: headings wipe up, copy follows, windows rise; lists stagger ----------
  (() => {
    if (RM || !('IntersectionObserver' in window)) return;
    if (CSS.supports && CSS.supports('animation-timeline: view()')) document.documentElement.classList.add('sd');
    const mark = (sel, kind = '', d = 0, step = 0) => $$(sel).forEach((el, i) => {
      if (el.closest('.hero') || el.classList.contains('rv')) return;
      el.classList.add('rv'); if (kind) el.classList.add('rv--' + kind);
      el.style.setProperty('--d', d + i * step + 'ms');
    });
    mark('section h2', 'h', 80);
    mark('.fr__sub, .end .sub, .ask__tabs', '', 220);
    mark('.fr__hint, .fr__seg', '', 300);
    mark('.join', '', 340);
    mark('.ask__win, .fr__cmp, .sv-panel', 'panel', 160);
    mark('#svList > *', '', 200, 70);
    mark('.pv__f', '', 220, 140);
    mark('.year', '', 200);
    mark('.foot__brand, .foot__col', '', 0, 80);
    // a clipped heading never counts as visible, so each heading is watched through its parent
    const map = new Map();
    $$('.rv').forEach((el) => { const t = el.classList.contains('rv--h') ? el.parentElement : el; if (!map.has(t)) map.set(t, []); map.get(t).push(el); });
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { map.get(e.target).forEach((el) => el.classList.add('in')); io.unobserve(e.target); } }), { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    map.forEach((_, t) => io.observe(t));
  })();
  // ---------- 5 · Founder's note: words light up as the pinned note scrolls ----------
  (() => {
    const p = $('#ntP'); if (!p) return; const sec = p.closest('.nt');
    // words stay whole on a line; inside each word every letter is its own span, inked in turn
    const split = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) { const f = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach((t) => { if (!t) return; if (/^\s+$/.test(t)) { if (n.parentNode === p) { f.append(t); return; } const c = document.createElement('span'); c.className = 'c s'; c.textContent = ' '; f.append(c); return; }
          const w = document.createElement('span'); w.className = 'w'; [...t].forEach((ch) => { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; w.append(c); }); f.append(w); }); n.replaceWith(f); }
      else if (n.nodeType === 1 && !n.classList.contains('nt__i')) split(n);
    });
    split(p);
    const items = $$('.c, .nt__i', p);
    const pen = $('.nt__pen', p);
    if (RM) { items.forEach((el) => el.classList.add('on')); return; }
    // one line per scroll step: each step of the pinned scroll writes the next line of text, as it wraps on this screen
    // ends[i] = index of the first item after line i; worked out from where each letter sits, again on resize
    const breaks = () => { const out = []; let c = null;
      items.forEach((el, i) => { const r = el.getBoundingClientRect(), m = r.top + r.height / 2;
        if (c !== null && m - c > 12) out.push(i); if (c === null || m - c > 12) c = m; });
      out.push(items.length); return out; };
    let ends = breaks(), done = 0, target = 0, busy = false, py = -1;
    addEventListener('resize', () => { ends = breaks(); });
    const place = (at, glide) => {
      const pr = p.getBoundingClientRect(), r = at.getBoundingClientRect();
      const x = r.right - pr.left - pen.offsetWidth * .18, y = r.top + r.height * .62 - pr.top;
      // a new line: the hand lifts and lands there, it never drags back across the words
      pen.style.transition = Math.abs(y - py) > 4 || !glide ? 'opacity .3s' : 'translate .16s linear, opacity .3s';
      pen.style.translate = `${x}px ${y}px`; py = y;
    };
    const write = async () => {
      if (busy) return; busy = true;
      while (done < ends[Math.min(target, ends.length) - 1]) {
        const stop = ends.find((e) => e > done);
        pen.classList.add('on');
        // written slowly, letter by letter, like a hand
        for (let first = true; done < stop; first = false) { items[done].classList.add('on'); place(items[done], !first); done++; await new Promise((r) => setTimeout(r, 62)); }
        // a short breath between lines when the reader scrolled past several at once
        if (done < ends[Math.min(target, ends.length) - 1]) await new Promise((r) => setTimeout(r, 350));
      }
      pen.classList.toggle('on', done < items.length);
      busy = false;
    };
    const tick = () => {
      const r = sec.getBoundingClientRect(), run = sec.offsetHeight - innerHeight;
      const k = clamp((-r.top + innerHeight * 0.2) / run, 0, 1);
      // the first line starts as the note pins; the rest arrive one per equal step of scroll
      const t = Math.min(ends.length, Math.floor(k * ends.length) + (r.top <= innerHeight * 0.2 ? 1 : 0));
      if (t > target) { target = t; write(); }
    };
    // pinned, the note sits in the middle of the screen; before and after, it keeps the section's own spacing
    const stick = $('.nt__stick', sec);
    // small viewport height: a phone's address bar sliding in and out never shifts the note
    let cw = 0; const centre = () => { if (innerWidth === cw) return; cw = innerWidth; stick.style.top = `calc((100svh - ${stick.offsetHeight}px) / 2)`; };
    centre(); addEventListener('resize', centre);
    addEventListener('scroll', tick, { passive: true }); tick();
  })();
  // ---------- footer mark: squares sampled from the icon pop in centre-out, then the icon settles ----------
  (() => {
    const m = $('#endMark'); if (!m || RM) return;
    const box = $('.end__dots', m), list = m.dataset.dots.split(' ');
    list.forEach((d) => { const [, k, c, r, hex] = d.match(/^(\d+)([a-t])([a-t])([0-9a-f]{6})$/);
      const i = document.createElement('i'); i.style.left = (c.charCodeAt(0) - 97) * 4.92 + 15 + 'px'; i.style.top = (r.charCodeAt(0) - 97) * 4.92 + 15 + 'px';
      i.style.background = '#' + hex; i.style.transitionDelay = k * 9 + 'ms'; box.append(i); });
    m.classList.add('dots'); let done = false;
    inView(m, async (on) => { if (!on || done) return; done = true;
      m.classList.add('built'); await wait(1150); m.classList.add('icon'); await wait(160); m.classList.add('done'); }, 0.6);
  })();
  // ---------- the thread: a step marker carries the story from each section into the next ----------
  (() => {
    const links = ['ask', 'how', 'save', 'privacy', 'why', 'get'].map((id) => {
      const sec = document.getElementById(id); if (!sec) return null;
      const d = document.createElement('div'); d.className = 'thread'; d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<div class="thread__in"><span></span><b><svg viewBox="0 0 16 16"><path d="M8 3v10M3.5 8.5 8 13l4.5-4.5"/></svg></b><span></span></div>';
      sec.before(d); return { d, k: RM ? 1 : 0 };
    }).filter(Boolean);
    const set = (l) => { l.d.style.setProperty('--k', l.k); l.d.classList.toggle('done', l.k >= .5); };
    links.forEach(set);
    if (RM) return;
    const tick = () => links.forEach((l) => {
      if (l.k >= 1) return;
      // draws as it rises through the lower part of the screen; once drawn it stays
      const k = Math.max(l.k, clamp((innerHeight * 0.95 - l.d.getBoundingClientRect().top) / (innerHeight * 0.4), 0, 1));
      if (k !== l.k) { l.k = k; set(l); }
    });
    addEventListener('scroll', tick, { passive: true }); tick();
  })();
})();

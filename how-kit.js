/* How it works scenes: fills [data-scene] with its markup; play(el) replays it. */
window.HowKit = (() => {
  const bar = (t) => `<div class="hs__bar"><i></i><i></i><i></i><span>${t}</span></div>`;
  const S = {
    keys: () => `${bar('Any app on your Mac')}<div class="hs__body"><div class="hk__keys"><div class="hk__key"><b>⇧</b>shift</div><div class="hk__key"><b>⇧</b>shift</div></div>
      <div class="hx hx--pill"><div><p class="hk__pill"><img src="assets/chronicle-icon.png" alt=""><span><b>Hey, I’m Chronicle.</b><small>I help you keep track of your work worth remembering.</small></span></p></div></div></div>`,
    highlight: () => `${bar('<img src="assets/Slack.png" alt="">Slack · #team')}<div class="hs__body"><div class="hh__msg"><span class="hh__face">P</span><div>
      <p class="hh__who"><b>Priya</b><span>10:42 AM</span></p><p class="hh__txt"><span class="hh__sel">The new onboarding is performing really well. Activation is up 18% since launch, and setup tickets have nearly halved. Testing every step with real customers made the difference. Great work!</span></p></div></div>
      <span class="hx hx--saved"><span><span class="sv-saved hh__saved"><img src="assets/chronicle-icon.png" width="16" height="16" alt="">Saved to Chronicle</span></span></span></div>`,
    sort: () => `${bar('<img src="assets/chronicle-icon.png" alt="">Chronicle')}<div class="hs__body"><div class="hc">
      <div class="hc__card"><div class="hc__slot"><span class="chip" data-t="recog">Recognition</span></div><p class="hc__q">“The new onboarding is performing really well. Activation is up 18% since launch, and setup tickets have nearly halved. Testing every step with real customers made the difference. Great work!”</p><small>Slack message from Priya · Today</small></div>
      <p class="hc__ai"><i></i>Chronicle’s AI is sorting what you saved</p>
      <div class="hc__kinds"><span class="chip" data-t="done">Completed work</span><span class="chip" data-t="outc">Outcome</span><span class="chip" data-t="recog">Recognition</span><span class="chip" data-t="feed">Feedback</span></div></div></div>`,
    timeline: () => {
      const P = [[.06, 46, 'outc'], [.12, 70, 'recog'], [.2, 38, 'done'], [.29, 58, 'feed'], [.37, 84, 'outc'], [.45, 44, 'done'], [.55, 66, 'recog'], [.63, 50, 'done'], [.71, 90, 'outc'], [.8, 40, 'feed'], [.88, 62, 'done'], [.95, 76, 'recog']];
      const pins = P.map(([f, h, t], i) => `<i class="ht__pin" style="left:calc(4% + ${f} * 92%);--h:${h}px;--c:var(--t-${t});--d:${(.25 + f * 3).toFixed(2)}s"></i>`).join('');
      return `${bar('<img src="assets/chronicle-icon.png" alt="">Your year in Chronicle')}<div class="hs__body" style="padding:0"><div class="ht">
        <p class="ht__count"><b data-n>0</b><span>saved this year</span></p>${pins}<div class="ht__axis"></div><div class="ht__fill"></div>
        <div class="ht__tag"><div class="hc__card"><span class="chip" data-t="outc">Outcome</span><p>Grew sign-ups by 23%</p><small>Analytics report · Sep 14</small></div></div>
        <div class="ht__m"><span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span></div></div></div>`;
    },
  };
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timers = new WeakMap();
  const play = (el) => {
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    const n = el.querySelector('[data-n]'); if (n) { clearInterval(timers.get(el)); let k = 0; n.textContent = '0';
      if (RM) { n.textContent = '48'; return; } const t = setInterval(() => { k += 1; n.textContent = String(k * 4); if (k >= 12) clearInterval(t); }, 270); timers.set(el, t); }
  };
  document.querySelectorAll('[data-scene]').forEach((el) => { el.classList.add('hs'); el.innerHTML = S[el.dataset.scene](); el.setAttribute('aria-hidden', 'true'); });
  return { play };
})();

/* Chronicle private beta: every email form on the site ([data-join]) adds the address to the waitlist.
   Storage: Supabase "Chronicle" project, table public.beta_waitlist, written only through the
   join_beta_waitlist() function (see marketing/supabase/beta_waitlist.sql). The key below is the
   project's publishable key: it is meant to be public and can only call that function. */
(() => {
  const SUPABASE_URL = 'https://tjmzijckxucajdjhbuxm.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_Kp22w8I8ewmtZdLZR34j8w_EyZYEl4K';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OK = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

  const join = async (email, source) => {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/join_beta_waitlist`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_email: email, p_source: source }),
    });
    if (!r.ok) throw new Error(String(r.status));
  };

  for (const form of $$('[data-join]')) {
    const msg = $('.join__msg', form), input = $('input[type=email]', form), btn = $('button[type=submit]', form);
    const label = btn.innerHTML, source = form.dataset.join || 'waitlist';
    input.addEventListener('input', () => { form.classList.remove('is-err'); msg.textContent = ''; msg.classList.remove('is-err'); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = input.value.trim();
      msg.classList.remove('is-err', 'is-ok'); form.classList.remove('is-err');
      if (!OK.test(email)) {
        msg.textContent = 'Enter an email address so we can reach you.'; msg.classList.add('is-err'); form.classList.add('is-err'); input.focus(); return;
      }
      btn.disabled = true; form.classList.add('is-busy'); btn.innerHTML = '<span class="spin" aria-hidden="true"></span>Joining…';
      try {
        await join(email, source);
        form.classList.remove('is-busy'); form.classList.add('is-sent');
        // a page can stage its own success; otherwise the line under the form says thanks
        const done = new CustomEvent('beta:joined', { bubbles: true, cancelable: true, detail: { email } });
        if (form.dispatchEvent(done)) { msg.classList.add('is-ok'); msg.textContent = 'You’re on the list. Thanks for being in touch.'; }
      } catch {
        btn.disabled = false; form.classList.remove('is-busy'); btn.innerHTML = label;
        msg.classList.add('is-err'); msg.textContent = 'That didn’t go through. Check your connection and try again.';
      }
    });
  }

  // ---------- beta + sign-in pages: the brag file takes the new entry ----------
  const stage = $('[data-stage]');
  if (stage) {
    stage.addEventListener('beta:joined', (e) => {
      e.preventDefault();
      const { email } = e.detail;
      $$('[data-email]', stage).forEach((n) => { n.textContent = email; });
      stage.classList.add('is-joined');
      const head = $('[data-done-head]', stage); if (head) setTimeout(() => head.focus({ preventScroll: true }), RM ? 0 : 450);
      const n = $('[data-count]', stage); if (n) setTimeout(() => { n.textContent = String(+n.textContent + 1); n.classList.add('is-bumped'); }, RM ? 0 : 900);
    });
  }

  // ---------- subpages: the phone menu ----------
  const nav = $('#nav'); if (!nav || window.__chronicleNav) return;
  const menu = $('.nav__menu', nav), sheet = $('#navSheet');
  if (menu && sheet) {
    const open = (on) => { menu.setAttribute('aria-expanded', on); sheet.hidden = !on; nav.classList.toggle('is-open', on); };
    menu.addEventListener('click', () => open(sheet.hidden));
    sheet.addEventListener('click', (e) => { if (e.target.closest('a')) open(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') open(false); });
  }
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
})();

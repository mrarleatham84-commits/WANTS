(() => {
 const say = t => { msg.textContent = t; };
 const stop = (e, t) => { e.preventDefault(); e.stopImmediatePropagation(); if (t) say(t); };
 // Latest date of birth that is 18 today
 const adultBy = () => {
  const d = new Date(), pad = n => String(n).padStart(2, '0');
  const day = d.getMonth() === 1 && d.getDate() === 29 ? 28 : d.getDate();
  return `${d.getFullYear() - 18}-${pad(d.getMonth() + 1)}-${pad(day)}`;
 };

 // 18+ check, budget check and double-tap guard
 const busy = new Set();
 document.addEventListener('submit', e => {
  const form = e.target, dob = form.elements.dob, min = form.elements.budget_min, max = form.elements.budget_max;
  if (dob && dob.value > adultBy()) return stop(e, 'You must be 18 or over to use WANTS.');
  if (min && max && (Number(min.value) < 0 || Number(max.value) < Number(min.value)))
   return stop(e, 'The highest budget must be the same as or more than the lowest.');
  if (busy.has(form)) return stop(e);
  busy.add(form);
  setTimeout(() => busy.delete(form), 15000);
 }, true);
 // An error message means the send finished, so allow another try
 new MutationObserver(() => { if (msg.textContent) busy.clear(); }).observe(msg, {childList: true, characterData: true, subtree: true});

 // Filled or expired Wants
 const wantPage = pages.want;
 pages.want = async function (id) {
  const w = check(await db.from('wants').select('buyer_id,sold,auto_renew,expires_at').eq('id', id).maybeSingle());
  if (!w) {
   app.innerHTML = '<h2>Want not available</h2><p>This Want has been filled, has expired or was removed.</p><a class="btn" href="#browse">Browse Wants</a>';
   return;
  }
  await wantPage.call(this, id);
  const closed = w.sold || (!w.auto_renew && w.expires_at && new Date(w.expires_at) < new Date());
  const form = document.getElementById('offer');
  if (closed && form) form.outerHTML = '<p>This Want has been filled or has expired, so new offers are closed.</p>';
 };

 // Full-screen box used for passwords
 function box(title, fields, button, send) {
  const back = document.createElement('div');
  back.style.cssText = 'position:fixed;inset:0;background:#000;z-index:25;overflow:auto;padding:24px';
  back.innerHTML = `<h2>${title}</h2><form>${fields}<button>${button}</button><button type="button" class="sec">Close</button></form><p role="status"></p>`;
  document.body.appendChild(back);
  const note = back.querySelector('p');
  back.querySelector('.sec').onclick = () => back.remove();
  back.querySelector('form').onsubmit = async e => {
   e.preventDefault();
   try { note.textContent = await send(e.target.elements); }
   catch (x) { note.textContent = x.message || String(x); }
   busy.delete(e.target);
  };
 }

 function addToForms() {
  app.querySelectorAll('input[name=dob]').forEach(i => { i.max = adultBy(); });
  const form = document.getElementById('in');
  if (!form || document.getElementById('forgot')) return;
  const b = document.createElement('button');
  b.type = 'button'; b.id = 'forgot'; b.className = 'sec'; b.textContent = 'Forgot password?';
  b.onclick = () => box('Reset your password',
   '<input name="email" type="email" placeholder="Your email" aria-label="Your email" required>', 'Send reset link',
   async f => {
    check(await db.auth.resetPasswordForEmail(f.email.value.trim(), {redirectTo: location.origin + location.pathname + '?reset=1'}));
    return 'If that email has an account, a reset link is on its way. Check spam too.';
   });
  form.appendChild(b);
 }
 new MutationObserver(addToForms).observe(app, {childList: true, subtree: true});
 addToForms();

 // Arriving from the reset email
 if (new URLSearchParams(location.search).get('reset') === '1') {
  const expired = location.hash.includes('error');
  db.auth.getSession().then(({data}) => {
   if (expired || !data.session) { say('That reset link has expired. Tap Forgot password to get a new one.'); return; }
   box('Choose a new password',
    '<input name="password" type="password" autocomplete="new-password" placeholder="New password (8 or more characters)" aria-label="New password" minlength="8" required><input name="again" type="password" autocomplete="new-password" placeholder="Type it again" aria-label="Confirm new password" minlength="8" required>',
    'Save password', async f => {
     if (f.password.value !== f.again.value) throw new Error('The two passwords do not match.');
     check(await db.auth.updateUser({password: f.password.value}));
     history.replaceState(null, '', location.pathname);
     return 'Password changed. You can close this box.';
    });
  });
 }

 // Admin page: remove chat photos no message uses any more
 let cleaned = false;
 async function clean() {
  if (cleaned || !user || location.hash !== '#admin') return;
  cleaned = true;
  const r = await db.rpc('admin_unused_photos');
  if (r.error || !r.data || !r.data.length) return;
  const gone = await db.storage.from('chat').remove(r.data);
  if (!gone.error && gone.data.length) say(`Removed ${gone.data.length} unused photo(s).`);
 }
 addEventListener('hashchange', () => setTimeout(clean, 500));

 db.auth.getSession().then(() => {
  setTimeout(clean, 500);
  if (location.hash.startsWith('#want-')) show();
 });
})();

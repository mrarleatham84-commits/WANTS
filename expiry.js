(() => {
 const oldPost = pages.post, oldMine = pages.mine;
 const tick = '<input type="checkbox" style="width:auto;margin-right:8px"';

 pages.post = async function (id) {
  await oldPost.call(this, id);
  const form = user && app.querySelector('form');
  if (!form) return;
  form.querySelector('button:last-of-type').insertAdjacentHTML('beforebegin',
   `<label style="display:block;margin:8px 0">${tick} name="auto_renew" value="true">Auto-reset: keep my Want listed after 30 days</label><p>Without Auto-reset, your Want is deleted after 30 days unless you accept an offer.</p>`);
 };

 pages.mine = async function (id) {
  await oldMine.call(this, id);
  if (!user) return;
  const rows = check(await db.from('wants').select('id,expires_at,auto_renew,sold').eq('buyer_id', user.id));
  const done = rows.length ? check(await db.from('offers').select('want_id').eq('status', 'accepted').in('want_id', rows.map(w => w.id))) : [];
  const kept = new Set(done.map(o => o.want_id));
  rows.forEach(w => {
   const link = app.querySelector(`.card a[href="#want-${w.id}"]`);
   if (!link) return;
   const card = link.closest('.card');
   if (w.sold || kept.has(w.id)) {
    card.insertAdjacentHTML('beforeend', '<br>Kept as a record');
    return;
   }
   const date = new Date(w.expires_at).toLocaleDateString('en-NZ');
   card.insertAdjacentHTML('beforeend',
    `<br>Expires ${date}<label style="display:block">${tick}${w.auto_renew ? ' checked' : ''}>Auto-reset</label>`);
   const box = card.querySelector('input[type=checkbox]');
   box.onchange = run(async () => {
    const r = await db.from('wants').update({ auto_renew: box.checked }).eq('id', w.id).select('id');
    if (r.error || !r.data.length) {
     box.checked = !box.checked;
     throw r.error || new Error('Auto-reset could not be saved.');
    }
    msg.textContent = 'Auto-reset saved.';
   });
  });
 };

 db.auth.getSession().then(() => {
  if (user && (location.hash === '#post' || location.hash === '#mine')) show();
 });
})();

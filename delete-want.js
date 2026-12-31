(() => {
 const oldMine = pages.mine;
 pages.mine = async function (id) {
  await oldMine.call(this, id);
  if (!user) return;
  const rows = check(await db.from('wants').select('id').eq('buyer_id', user.id).eq('sold', false));
  rows.forEach(w => {
   const link = app.querySelector(`.card a[href="#want-${w.id}"]`);
   if (!link) return;
   const btn = document.createElement('button');
   btn.type = 'button';
   btn.className = 'sec';
   btn.textContent = 'Delete Want';
   btn.onclick = run(async () => {
    if (!confirm('Delete this Want and all its offers and messages? This cannot be undone.')) return;
    const gone = check(await db.from('wants').delete().eq('id', w.id).select('id'));
    if (!gone.length) throw new Error('That Want could not be deleted.');
    await show();
    msg.textContent = 'Want deleted.';
   });
   link.closest('.card').appendChild(btn);
  });
 };
 db.auth.getSession().then(() => { if (user && location.hash === '#mine') show(); });
})();
;document.addEventListener('click', e => {
 const b = e.target.closest('#drawer #act');
 if (b && b.textContent === 'Delete' && !confirm('Are you sure you want to delete this? This cannot be undone.')) {
  e.preventDefault();
  e.stopImmediatePropagation();
 }
}, true);

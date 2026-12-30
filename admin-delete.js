(() => {
 let tab = 'people';
 const oldAdmin = pages.admin;
 pages.admin = function (id) { tab = 'people'; return oldAdmin.call(this, id); };
 document.addEventListener('click', e => {
  const t = e.target.closest('button[data-tab]');
  if (t) tab = t.dataset.tab;
 }, true);

 new MutationObserver(() => {
  const drawer = document.getElementById('drawer');
  if (!drawer || drawer.hidden || tab !== 'people' || drawer.querySelector('#del-account')) return;
  const info = {};
  drawer.querySelectorAll('.card b').forEach(b => info[b.textContent] = (b.nextSibling?.textContent || '').trim());
  if (!info.id || info.id === user.id) return;
  const btn = document.createElement('button');
  btn.id = 'del-account';
  btn.textContent = 'Delete account';
  btn.onclick = run(async () => {
   const typed = prompt(`This permanently deletes ${info.email || 'this account'}, including Wants, offers and messages. Type DELETE to confirm.`);
   if (typed !== 'DELETE') return;
   check(await db.rpc('admin_delete_account', { target: info.id }));
   await show();
   msg.textContent = 'Account deleted.';
  });
  drawer.appendChild(btn);
 }).observe(document.getElementById('app'), { childList: true, subtree: true });
})();

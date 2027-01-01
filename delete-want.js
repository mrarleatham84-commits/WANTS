(() => {
 // Put each message's Delete button in its top right corner
 const css = document.createElement('style');
 css.textContent = '.bub:has(button[data-del],button[data-hide]){position:relative;padding-right:96px;min-height:48px}.bub button[data-del],.bub button[data-hide]{position:absolute;top:6px;right:6px;margin:0}';
 document.head.appendChild(css);

 async function addDelete() {
  const page = location.hash.slice(1), head = app.querySelector('h2');
  const one = page.startsWith('want-') ? page.slice(5) : '';
  const name = {mine: 'My Wants', messages: 'Messages'}[page];
  if (!user || !head || head.dataset.del || (!one && head.textContent !== name)) return;
  head.dataset.del = '1';
  const wants = check(await db.from('wants').select('id,title,sold').eq('buyer_id', user.id).order('created_at', {ascending: false}));
  if (!head.isConnected) return;

  const button = w => {
   const btn = document.createElement('button');
   btn.type = 'button';
   btn.className = 'sec';
   btn.textContent = 'Delete Want';
   btn.onclick = run(async () => {
    const extra = w.sold ? ' It has an accepted offer, so the record is removed for you AND the seller.' : '';
    if (!confirm(`Are you sure you want to delete "${w.title}" with all its offers and messages?${extra} This cannot be undone.`)) return;
    const gone = check(await db.from('wants').delete().eq('id', w.id).select('id'));
    if (!gone.length) throw new Error('That Want could not be deleted.');
    if (one) location.hash = 'mine'; else await show();
    msg.textContent = 'Want deleted.';
   });
   return btn;
  };

  if (one) {
   const w = wants.find(x => String(x.id) === one);
   if (w) head.after(button(w));
  } else if (page === 'messages') {
   if (!wants.length) return;
   const box = document.createElement('div');
   box.innerHTML = `<h3>Your Wants (${wants.length})</h3>`;
   wants.forEach(w => {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<b>${esc(w.title)}</b>${w.sold ? ' <span class="pill accepted">accepted</span>' : ''}<br>`;
    card.appendChild(button(w));
    box.appendChild(card);
   });
   app.appendChild(box);
  } else {
   wants.forEach(w => {
    const link = app.querySelector(`.card a[href="#want-${w.id}"]`);
    if (link) link.closest('.card').appendChild(button(w));
   });
  }
 }
 const watch = run(addDelete);
 new MutationObserver(() => watch()).observe(app, {childList: true, subtree: true});
 watch();
})();
;document.addEventListener('click', e => {
 const b = e.target.closest('#drawer #act');
 if (b && b.textContent === 'Delete' && !confirm('Are you sure you want to delete this? This cannot be undone.')) {
  e.preventDefault();
  e.stopImmediatePropagation();
 }
}, true);

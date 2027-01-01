(() => {
 let tab = '', report = '';
 // Remember which report the admin has open
 document.addEventListener('click', e => {
  const t = e.target.closest('button[data-tab]'), row = e.target.closest('#list .row');
  if (t) tab = t.dataset.tab;
  if (row) report = row.dataset.id;
 }, true);

 // Admin: reply box inside an open report
 function replyBox() {
  const drawer = document.getElementById('drawer');
  if (!drawer || tab !== 'reports' || !drawer.querySelector('#act') || drawer.querySelector('#reply')) return;
  const id = report, box = document.createElement('div');
  box.id = 'reply';
  box.innerHTML = '<textarea placeholder="Your reply to the person who reported" aria-label="Your reply" maxlength="1000"></textarea><button type="button">Send reply</button><p role="status"></p>';
  drawer.appendChild(box);
  const text = box.querySelector('textarea'), send = box.querySelector('button'), note = box.querySelector('p');
  send.onclick = async () => {
   const body = text.value.trim();
   if (!body) return;
   send.disabled = true;
   const r = await db.rpc('admin_reply_report', {p_report: String(id), p_body: body});
   send.disabled = false;
   note.textContent = r.error ? r.error.message : 'Reply sent.';
   if (!r.error) text.value = '';
  };
 }

 // Member: updates about their reports, on the Messages page
 async function updates() {
  const head = app.querySelector('h2');
  if (!user || location.hash !== '#messages' || !head || head.textContent !== 'Messages' || head.dataset.rep) return;
  head.dataset.rep = '1';
  const rows = check(await db.from('report_updates').select('*').order('created_at', {ascending: false}));
  const hidden = check(await db.from('hidden_chats').select('offer_id'));
  const list = rows.filter(u => !hidden.some(h => h.offer_id === 'r' + u.id));
  if (!head.isConnected || !list.length) return;
  const box = document.createElement('div');
  box.innerHTML = `<h3>From WANTS (${list.length})</h3>`;
  list.forEach(u => {
   const card = document.createElement('div');
   card.className = 'card';
   card.innerHTML = `<b>About your report</b> · ${new Date(u.created_at).toLocaleDateString('en-NZ')}<br>${esc(u.body)}<br><button type="button" class="sec">Delete</button>`;
   card.querySelector('button').onclick = run(async () => {
    if (!confirm('Delete this notice?')) return;
    check(await db.from('hidden_chats').upsert({user_id: user.id, offer_id: 'r' + u.id, hidden_at: u.created_at}));
    card.remove();
   });
   box.appendChild(card);
  });
  head.after(box);
 }

 const watch = run(async () => { replyBox(); await updates(); });
 new MutationObserver(() => watch()).observe(app, {childList: true, subtree: true});
 watch();
})();

(() => {
 const css = document.createElement('style');
 css.textContent = '.bub{max-width:85%;width:fit-content;border-radius:14px;padding:8px 14px;margin:8px 0;background:#fff;color:#111}.bub.me{margin-left:auto;background:var(--lime)}.bub button{display:block;margin:6px 0 0;padding:4px 12px;font-size:.8em}.card .btn,.card button{margin:8px 8px 0 0;font-size:1em}';
 document.head.appendChild(css);
 const link = document.createElement('a');
 link.href = '#messages';
 link.textContent = 'Messages';
 document.querySelector('header a[href="#account"]').before(link);

 // Menu shows how many offers are waiting for your answer
 async function badge() {
  if (!user) { link.textContent = 'Messages'; return; }
  const r = await db.from('offers').select('seller_id,status').eq('status', 'pending');
  const b = await db.rpc('my_buddies');
  const n = (r.data || []).filter(o => o.seller_id !== user.id).length
   + (b.data || []).filter(x => x.incoming && !x.accepted).length;
  link.textContent = n ? `Messages (${n})` : 'Messages';
 }

 const buttons = (o, sold) => {
  if (o.status !== 'pending') return '';
  if (o.seller_id === user.id) return `<button type="button" class="sec" data-offer="${o.id}" data-s="withdrawn">Withdraw offer</button>`;
  return (sold ? '' : `<button type="button" data-offer="${o.id}" data-s="accepted">Accept</button>`)
   + `<button type="button" class="sec" data-offer="${o.id}" data-s="declined">Decline</button>`;
 };

 const wire = () => app.querySelectorAll('button[data-s]').forEach(b => b.onclick = run(async () => {
  const s = b.dataset.s;
  // fixes.js, if installed, already asks before accepting
  const asked = s === 'accepted' && document.querySelector('script[src="fixes.js"]');
  const ask = {accepted: 'Accept this offer? This cannot be undone.', declined: 'Decline this offer?', withdrawn: 'Withdraw your offer?'}[s];
  if (!asked && !confirm(ask)) return;
  const done = check(await db.from('offers').update({status: s}).eq('id', b.dataset.offer).select('id'));
  if (!done.length) throw new Error('That offer could not be changed.');
  await show();
  await badge();
  msg.textContent = 'Offer ' + s + '.';
 }));

 // Accept or decline a buddy request
 const wireBuddies = () => app.querySelectorAll('button[data-bud]').forEach(b => b.onclick = run(async () => {
  const yes = b.dataset.yes === '1';
  if (!yes && !confirm('Decline this buddy request?')) return;
  check(await db.rpc(yes ? 'buddy_accept' : 'buddy_remove', {p_other: b.dataset.bud}));
  await show();
  await badge();
  msg.textContent = yes ? 'Buddy accepted.' : 'Buddy request declined.';
 }));

 pages.messages = async function (id) {
  if (!user) { location.hash = 'account'; return; }
  const offers = check(await db.from('offers').select('*'));
  const ids = offers.map(o => o.id);
  const wants = ids.length ? check(await db.from('wants').select('id,title,sold').in('id', offers.map(o => o.want_id))) : [];
  const msgs = ids.length ? check(await db.from('messages').select('*').in('offer_id', ids).order('created_at', {ascending: false})) : [];
  const arch = new Set(check(await db.from('message_archive').select('message_id')).map(a => a.message_id));
  const hidden = check(await db.from('hidden_chats').select('offer_id,hidden_at'));
  // Time I deleted this conversation (0 if never). Anything up to then stays hidden from me.
  const cut = oid => Date.parse((hidden.find(h => h.offer_id === String(oid)) || {}).hidden_at || '') || 0;
  const gone = o => cut(o.id) && !msgs.some(m => m.offer_id === o.id && Date.parse(m.created_at) > cut(o.id));
  const delChat = o => `<button type="button" class="sec" data-chat="${o.id}">Delete conversation</button>`;
  const wireChats = () => app.querySelectorAll('button[data-chat]').forEach(b => b.onclick = run(async () => {
   const o = offers.find(x => String(x.id) === b.dataset.chat);
   const end = o.status === 'pending' ? (o.seller_id === user.id ? 'withdrawn' : 'declined') : '';
   const extra = end ? ` This offer is still waiting, so it will also be ${end}.` : '';
   if (!confirm(`Delete this conversation from your Messages? The other person keeps their copy.${extra}`)) return;
   if (end && !check(await db.from('offers').update({status: end}).eq('id', o.id).select('id')).length) throw new Error('That offer could not be changed.');
   const newest = msgs.find(m => m.offer_id === o.id) || o;
   check(await db.from('hidden_chats').upsert({user_id: user.id, offer_id: String(o.id), hidden_at: newest.created_at}));
   if (location.hash === '#messages') await show(); else location.hash = 'messages';
   await badge();
   msg.textContent = 'Conversation deleted.';
  }));
  const want = o => wants.find(w => w.id === o.want_id) || {};
  const title = o => esc(want(o).title || 'Want');
  const other = o => o.seller_id === user.id ? 'Buyer' : 'Seller';
  const side = o => o.seller_id === user.id ? 'You are selling' : 'You are buying';
  const pill = o => `<span class="pill ${esc(o.status)}">${esc(o.status)}</span>`;
  const live = msgs.filter(m => !arch.has(m.id) && !cut('m' + m.id) && !(Date.parse(m.created_at) <= cut(m.offer_id)));

  if (!id) {
   const last = o => live.find(m => m.offer_id === o.id);
   const when = o => (last(o) || o).created_at;
   const sorted = offers.filter(o => !gone(o)).sort((a, b) => when(b).localeCompare(when(a)));
   const card = o => {
    const m = last(o);
    const text = m ? (m.sender_id === user.id ? 'You: ' : other(o) + ': ') + esc(m.body ? m.body.slice(0, 80) : 'Photo') : 'No messages yet';
    return `<div class="card"><b>${title(o)}</b><br>${side(o)} · NZ$${o.price} ${pill(o)}<br>${text}<br><a class="btn" href="#messages-${o.id}">Open chat</a>${buttons(o, want(o).sold)}${delChat(o)}</div>`;
   };
   const open = o => o.status === 'pending' || o.status === 'accepted';
   const mine = o => o.status === 'pending' && o.seller_id !== user.id;
   const group = (name, list) => list.length ? `<h3>${name} (${list.length})</h3>` + list.map(card).join('') : '';
   const closed = sorted.filter(o => !open(o));
   const requests = (check(await db.rpc('my_buddies')) || []).filter(x => x.incoming && !x.accepted);
   const asks = requests.length ? `<h3>Buddy requests (${requests.length})</h3>` + requests.map(x => `<div class="card"><b>${esc(x.name)}</b> wants to be your buddy<br><button type="button" data-bud="${x.id}" data-yes="1">Accept buddy</button><button type="button" class="sec" data-bud="${x.id}" data-yes="0">Decline</button></div>`).join('') : '';
   app.innerHTML = '<h2>Messages</h2>' + asks
    + (group('Waiting for your answer', sorted.filter(mine))
     + group('Conversations', sorted.filter(o => open(o) && !mine(o)))
     + (closed.length ? `<details><summary>Closed (${closed.length})</summary>${closed.map(card).join('')}</details>` : '')
     || '<p>No conversations yet.</p>');
   wire();
   wireBuddies();
   wireChats();
   return;
  }

  const o = offers.find(x => String(x.id) === id);
  if (!o) { app.innerHTML = '<h2>Conversation not found</h2><a class="btn" href="#messages">Back to Messages</a>'; return; }
  const bubbles = await Promise.all(live.filter(m => m.offer_id === o.id).reverse().map(async m => {
   const img = m.photo ? `<br><img alt="Photo" src="${esc(await signedPhoto(m.photo))}" style="max-width:220px;border-radius:8px">` : '';
   return `<div class="bub${m.sender_id === user.id ? ' me' : ''}"><b>${m.sender_id === user.id ? 'You' : other(o)}:</b> ${esc(m.body || '')}${img}${m.sender_id === user.id ? `<button type="button" class="sec" data-del="${m.id}">Delete</button>` : `<button type="button" class="sec" data-hide="${m.id}">Delete</button>`}</div>`;
  }));
  const open = o.status === 'pending' || o.status === 'accepted';
  app.innerHTML = `<a class="btn" href="#messages">Back</a><button type="button" class="sec" id="again">Refresh</button>
   <h2>${title(o)}</h2><div class="card">${side(o)} · <b>NZ$${o.price}</b> ${pill(o)}<br>${esc(o.description)}<br>${esc(o.condition)} · ${esc(o.location)}<br>${buttons(o, want(o).sold)}<button type="button" class="sec" id="buddy">Add buddy</button>${delChat(o)}<br><a href="#want-${o.want_id}">View the Want</a></div>`
   + (bubbles.join('') || '<p>No messages yet.</p>')
   + (open ? `<form class="chat"><input name="body" placeholder="Write a message" aria-label="Write a message" maxlength="1000"><input name="photo" type="file" accept="image/jpeg,image/png,image/webp"><button>Send message</button></form>` : '<p>This conversation is closed.</p>')
   // the safety warning uses this marker to tell sellers from buyers
   + (o.seller_id === user.id ? '<span id="offer" hidden></span>' : '');
  wire();
  wireChats();
  document.getElementById('again').onclick = () => show();
  const add = document.getElementById('buddy');
  add.onclick = run(async () => {
   check(await db.rpc('buddy_add', {p_offer: String(o.id)}));
   add.textContent = 'Buddy request saved';
   add.disabled = true;
  });
  app.querySelectorAll('button[data-del]').forEach(b => b.onclick = run(async () => {
   if (!confirm('Delete this message?')) return;
   const gone = check(await db.from('messages').delete().eq('id', b.dataset.del).select('photo'));
   if (!gone.length) throw new Error('That message could not be deleted.');
   if (gone[0].photo) await db.storage.from('chat').remove([gone[0].photo]);
   await show();
  }));
  app.querySelectorAll('button[data-hide]').forEach(b => b.onclick = run(async () => {
   const m = msgs.find(x => String(x.id) === b.dataset.hide);
   if (!confirm('Delete this message from your view? The sender keeps their copy.')) return;
   await hide(m);
  }));
  const form = app.querySelector('form.chat');
  if (!form) return;
  form.dataset.offer = o.id;
  form.onsubmit = run(async () => {
   const body = form.querySelector('[name=body]').value.trim();
   const file = form.querySelector('[name=photo]').files[0];
   let photo = null;
   if (!body && !file) return;
   if (file) {
    photo = `${o.id}/${user.id}/${Date.now()}.${file.name.split('.').pop()}`;
    check(await db.storage.from('chat').upload(photo, file));
   }
   check(await db.from('messages').insert({offer_id: o.id, body, photo}));
   await show();
   scrollTo(0, document.body.scrollHeight);
  });
 };

 // Hide one received message from me only
 async function hide(m) {
  check(await db.from('hidden_chats').upsert({user_id: user.id, offer_id: 'm' + m.id, hidden_at: m.created_at}));
  await show();
 }

 // Messages shown on a Want's own page follow the same deletes
 const wantPage = pages.want;
 pages.want = async function (id) {
  await wantPage(id);
  const rows = [...app.querySelectorAll('button[data-arch]')];
  if (!user || !rows.length) return;
  const hidden = check(await db.from('hidden_chats').select('offer_id,hidden_at'));
  const msgs = check(await db.from('messages').select('id,offer_id,created_at').in('id', rows.map(b => b.dataset.arch)));
  const cut = key => Date.parse((hidden.find(h => h.offer_id === String(key)) || {}).hidden_at || '') || 0;
  rows.forEach(b => {
   const m = msgs.find(x => String(x.id) === b.dataset.arch), row = b.parentElement;
   if (!m) return;
   if (cut('m' + m.id) || Date.parse(m.created_at) <= cut(m.offer_id)) { row.remove(); return; }
   if (row.querySelector('button[data-msg]')) return;
   const del = document.createElement('button');
   del.type = 'button';
   del.className = 'sec';
   del.textContent = 'Delete';
   del.onclick = run(async () => {
    if (confirm('Delete this message from your view? The sender keeps their copy.')) await hide(m);
   });
   b.before(del);
  });
 };

 addEventListener('hashchange', badge);
 db.auth.getSession().then(() => { badge(); if (user && /^#(messages|want-)/.test(location.hash)) show(); });
})();

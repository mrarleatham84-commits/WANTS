(() => {
 const link = document.createElement('a');
 link.href = '#messages';
 link.textContent = 'Messages';
 document.querySelector('header a[href="#account"]').before(link);

 pages.messages = async function (id) {
  if (!user) { location.hash = 'account'; return; }
  const offers = check(await db.from('offers').select('*'));
  const ids = offers.map(o => o.id);
  const wants = ids.length ? check(await db.from('wants').select('id,title').in('id', offers.map(o => o.want_id))) : [];
  const msgs = ids.length ? check(await db.from('messages').select('*').in('offer_id', ids).order('created_at', {ascending: false})) : [];
  const arch = new Set(check(await db.from('message_archive').select('message_id')).map(a => a.message_id));
  const title = o => esc((wants.find(w => w.id === o.want_id) || {}).title || 'Want');
  const role = o => o.seller_id === user.id ? 'Buyer' : 'Seller';
  const live = msgs.filter(m => !arch.has(m.id));

  if (!id) {
   const last = o => live.find(m => m.offer_id === o.id);
   const when = o => (last(o) || o).created_at;
   const list = offers.filter(o => last(o) || o.status === 'pending' || o.status === 'accepted')
    .sort((a, b) => when(b).localeCompare(when(a)));
   app.innerHTML = '<h2>Messages</h2>' + (list.map(o => {
    const m = last(o);
    const text = m ? (m.sender_id === user.id ? 'You: ' : role(o) + ': ') + esc(m.body ? m.body.slice(0, 80) : 'Photo') : 'No messages yet';
    return `<div class="card"><a href="#messages-${o.id}"><b>${title(o)}</b></a><br>${role(o) === 'Buyer' ? 'You are selling' : 'You are buying'} · NZ$${o.price} <span class="pill ${esc(o.status)}">${esc(o.status)}</span><br>${text}</div>`;
   }).join('') || '<p>No conversations yet.</p>');
   return;
  }

  const o = offers.find(x => String(x.id) === id);
  if (!o) { app.innerHTML = '<h2>Conversation not found</h2><a class="btn" href="#messages">Back to Messages</a>'; return; }
  const bubbles = await Promise.all(live.filter(m => m.offer_id === o.id).reverse().map(async m => {
   const img = m.photo ? `<br><img alt="Photo" src="${esc(await signedPhoto(m.photo))}" style="max-width:220px;border-radius:8px">` : '';
   return `<div class="card"><b>${m.sender_id === user.id ? 'You' : role(o)}:</b> ${esc(m.body || '')}${img}</div>`;
  }));
  const open = o.status === 'pending' || o.status === 'accepted';
  app.innerHTML = `<a class="btn" href="#messages">Back</a><h2>${title(o)}</h2><p><a href="#want-${o.want_id}" style="color:var(--lime)">View the Want and offer</a></p>`
   + (bubbles.join('') || '<p>No messages yet.</p>')
   + (open ? `<form class="chat"><input name="body" placeholder="Write a message" aria-label="Write a message" maxlength="1000"><input name="photo" type="file" accept="image/jpeg,image/png,image/webp"><button>Send message</button></form>` : '<p>This conversation is closed.</p>')
   // the safety warning uses this marker to tell sellers from buyers
   + (o.seller_id === user.id ? '<span id="offer" hidden></span>' : '');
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
  });
 };

 db.auth.getSession().then(() => { if (user && location.hash.startsWith('#messages')) show(); });
})();

(() => {
const app = document.getElementById('app'), note = t => { document.getElementById('msg').textContent = t; };
let wall = null;

async function status() {
 const {data} = await db.auth.getSession();
 if (!data.session) return;
 const r = await db.rpc('is_active', {p: data.session.user.id});
 if (r.error) { note('Account check failed: ' + r.error.message); return; }
 if (r.data || wall) return;
 wall = document.createElement('div');
 wall.style.cssText = 'position:fixed;inset:0;background:#000;z-index:15;overflow:auto;padding:24px;text-align:center';
 wall.innerHTML = '<h2>Your account is deactivated</h2><p>Your Wants are hidden from others.</p><p id="ac-err"></p><button type="button" id="ac-on">Reactivate my account</button><button type="button" class="sec" id="ac-out">Sign out</button>';
 document.body.appendChild(wall);
 document.getElementById('ac-on').onclick = async () => {
  const x = await db.rpc('reactivate_me');
  if (x.error) { document.getElementById('ac-err').textContent = x.error.message; return; }
  location.reload();
 };
 document.getElementById('ac-out').onclick = async () => { await db.auth.signOut(); location.reload(); };
}

function addSection() {
 if (!document.getElementById('out') || document.getElementById('ac-off')) return;
 const box = document.createElement('div');
 box.className = 'card';
 box.innerHTML = '<b>Deactivate account</b><p>Hides your Wants, withdraws your waiting offers and stops you posting or messaging. Sign in any time to reactivate. Withdrawn offers stay withdrawn. This does not delete your information.</p><button type="button" id="ac-off">Deactivate my account</button>';
 app.appendChild(box);
 document.getElementById('ac-off').onclick = async () => {
  if (!confirm('Deactivate your account?')) return;
  const x = await db.rpc('deactivate_me');
  if (x.error) { note(x.error.message); return; }
  status();
 };
}

new MutationObserver(addSection).observe(app, {childList: true});
addSection();
db.auth.onAuthStateChange(() => setTimeout(status, 0));
})();

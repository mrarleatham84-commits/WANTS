(() => {
const VERSION = '2026-12-30';              // change this when the wording changes: everyone is asked again
const OPERATOR = 'the creator of WANTS';   // put your legal name or business name here
const CONTACT = 'mrarleatham84@gmail.com'; // public contact for privacy requests

const DOCS = {
 Terms: [
  ['About WANTS', `WANTS is run by ${OPERATOR}. Buyers post Wants and sellers send offers. We are not the buyer or seller, we do not handle payment or delivery, and we do not check members, items or offers.`],
  ['Who can join', 'You must be 18 or over, give true details, keep your password private and use your own account.'],
  ['Your deals', 'Any sale is between buyer and seller. Check the item and the person before you pay. You are responsible for following the law, including any duties you have as a trader.'],
  ['Not allowed', 'Illegal, stolen, counterfeit or recalled goods; weapons; drugs; adult material; animals sold unlawfully; scams, spam, harassment, hate or threats; and using another person’s information without permission.'],
  ['Your content', 'You keep ownership of what you post. You let us store and show it so the service can work. Only post photos and words you have the right to use.'],
  ['Moderation', 'We may remove content, or suspend or close accounts, that break these terms or put people at risk. You can report or block members, and ask us to review a decision.'],
  ['Our responsibility', 'The service is provided as it is and may have faults or downtime. As far as the law allows, we are not liable for deals between members. Nothing here removes rights you have under New Zealand law, including the Consumer Guarantees Act and Fair Trading Act.'],
  ['Changes and law', 'We will ask you to accept important changes. New Zealand law applies.']
 ],
 Privacy: [
  ['What we collect', 'Name, date of birth, email, phone, address, profile photo, your Wants, offers, messages, chat photos, buddies, blocks, reports, and when you accepted these terms.'],
  ['Why', 'To run your account, connect buyers and sellers, confirm you are an adult, keep members safe and meet legal duties. Account details are needed to join.'],
  ['Who can see it', 'Wants are public. Offers and messages are shown to the people involved. Profile photos can be viewed by anyone who has the link. WANTS administrators can see account details, Wants, offers and reports to run and protect the service.'],
  ['Providers', 'Supabase stores our data and sign-ins, and GitHub hosts the website. The site also loads files from jsDelivr and Google Fonts. These providers may process information outside New Zealand. We do not sell your information.'],
  ['Keeping it', 'We keep information while your account is open, then delete it unless it is needed for a legal or safety reason. Archiving a message only hides it.'],
  ['Your rights', `Under the Privacy Act 2020 you can ask to see or correct your information. You can also ask us to delete your account. Email ${CONTACT}. You can complain to the Privacy Commissioner at privacy.org.nz.`],
  ['Security', 'We limit who can access information, but no system is perfectly secure. If a privacy breach is likely to cause serious harm, we will tell you and the Privacy Commissioner.']
 ],
 Safety: [
  ['Before you pay', 'See the item first where you can. Be wary of deposits, rush requests and prices that seem too good.'],
  ['Meeting', 'Meet in a busy public place and tell someone where you are going.'],
  ['Protect yourself', 'Never share passwords, verification codes or ID numbers. Report anything suspicious. In an emergency call 111.']
 ]
};

const WARN = {
 seller: 'Safety check before your first contact as a seller: only offer legal items you have the right to sell. Never share passwords, codes or ID numbers. Be wary of overpayments and fake payment screenshots. Continue?',
 buyer: 'Safety check before your first contact as a buyer: WANTS does not check sellers or handle payment. See the item before you pay, be wary of deposits and meet somewhere public. Continue?'
};

const css = document.createElement('style');
css.textContent = '.lg-back{position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:20;overflow:auto;padding:16px}.lg-box{max-width:640px;margin:auto;background:#fff;color:#111;border-radius:12px;padding:20px;border-top:8px solid #FF007A}.lg-box h2,.lg-box h3{color:#111}.lg-box input,.lg-tick input{width:auto;margin-right:8px}.lg-link{background:none;border:0;color:#D6FF00;text-decoration:underline;padding:6px 10px;margin:0}.lg-box .lg-link{color:#111}.lg-foot{text-align:center;padding:16px}';
document.head.appendChild(css);

const el = (tag, props = {}, kids = []) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const link = name => el('button', {type: 'button', className: 'lg-link', textContent: name, onclick: () => read(name)});
const overlay = box => { const back = el('div', {className: 'lg-back'}, [box]); back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); document.body.appendChild(back); return back; };
function read(name) {
 const box = el('div', {className: 'lg-box'}, [el('h2', {textContent: name})]);
 DOCS[name].forEach(([h, t]) => box.append(el('h3', {textContent: h}), el('p', {textContent: t})));
 box.append(el('p', {textContent: 'Version ' + VERSION}));
 const back = overlay(box);
 box.append(el('button', {type: 'button', textContent: 'Close', onclick: () => back.remove()}));
}
const tickLabel = input => el('label', {className: 'lg-tick'}, [input, 'I am 18 or over, I accept the Terms and I have read the Privacy Statement.']);

document.body.append(el('footer', {className: 'lg-foot'}, ['Terms', 'Privacy', 'Safety'].map(link)));

function addTick() {
 const form = document.getElementById('up');
 if (!form || form.querySelector('.lg-tick')) return;
 const tick = tickLabel(el('input', {type: 'checkbox', required: true}));
 form.querySelector('button').before(tick, el('div', {}, [link('Terms'), link('Privacy')]));
}
new MutationObserver(addTick).observe(document.getElementById('app'), {childList: true, subtree: true});
addTick();

let gate = null;
async function checkAccepted(session) {
 if (!session) { if (gate) gate.remove(); gate = null; return; }
 const r = await db.from('terms_accepted').select('version').eq('version', VERSION);
 if (r.error) { console.error(r.error); document.getElementById('msg').textContent = 'Terms check failed: ' + r.error.message; return; }
 if (r.data.length || gate) return;
 const input = el('input', {type: 'checkbox'}), note = el('p');
 const agree = el('button', {type: 'button', textContent: 'Agree and continue', disabled: true});
 input.onchange = () => { agree.disabled = !input.checked; };
 agree.onclick = async () => {
  const s = await db.from('terms_accepted').insert({version: VERSION});
  if (s.error && s.error.code !== '23505') { note.textContent = s.error.message; return; }
  gate.remove(); gate = null;
  read('Safety');
 };
 const out = el('button', {type: 'button', className: 'sec', textContent: 'Sign out', onclick: async () => { await db.auth.signOut(); location.reload(); }});
 gate = overlay(el('div', {className: 'lg-box'}, [el('h2', {textContent: 'Before you continue'}), el('div', {}, [link('Terms'), link('Privacy'), link('Safety')]), tickLabel(input), note, agree, out]));
}
db.auth.onAuthStateChange((_, session) => setTimeout(() => checkAccepted(session), 0));

// Each warning shows once per account: seller's first contact and buyer's first contact.
let me = null;
db.auth.onAuthStateChange((_, session) => { me = session && session.user; });
function warn(role, e) {
 const key = 'warned_' + role;
 if (!me || (me.user_metadata || {})[key]) return;
 if (!confirm(WARN[role])) { e.preventDefault(); e.stopImmediatePropagation(); return; }
 me.user_metadata = {...me.user_metadata, [key]: true};
 setTimeout(() => db.auth.updateUser({data: {[key]: true}}), 0);
}
const role = () => document.getElementById('offer') ? 'seller' : 'buyer'; // the offer form only shows on other people's Wants
document.addEventListener('submit', e => {
 if (e.target.id === 'offer') warn('seller', e);
 else if (e.target.classList.contains('chat')) warn(role(), e);
}, true);
document.addEventListener('click', e => { if (e.target.closest('button[data-s="accepted"]')) warn('buyer', e); }, true);
})();

;document.querySelector('main').insertAdjacentHTML('afterend',
 `<details style="max-width:720px;margin:auto;padding:18px">
  <summary>Terms: how long Wants stay listed</summary>
  <p>A Want stays listed for 30 days. After that, it and its offers are permanently deleted, unless you have turned on Auto-reset or accepted an offer.</p>
  <p>Auto-reset starts a new 30-day period each time the last one ends. You can turn it on when posting, or on or off later in My Wants.</p>
  <p>Wants with an accepted offer are kept as a record.</p>
 </details>`);

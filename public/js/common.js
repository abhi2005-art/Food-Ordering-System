// Shared helpers: API calls, header/footer, cart and messages.
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rupees = (n) => '₹' + n.toLocaleString('en-IN');
const formData = (form) => Object.fromEntries(new FormData(form));

async function api(url, body) {
  const res = await fetch(url, body === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || 'Request failed.');
  return data;
}

function toast(message, isError) {
  $('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast' + (isError ? ' error' : '');
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.append(el);
  setTimeout(() => el.remove(), 3500);
}
window.addEventListener('unhandledrejection', (e) => toast(e.reason.message, true));

// The cart stores only item ids and quantities. Prices come from the server.
const cart = {
  get() {
    try {
      const data = JSON.parse(localStorage.getItem('ff-cart'));
      return Array.isArray(data) ? data : [];
    } catch { return []; }
  },
  save(lines) { localStorage.setItem('ff-cart', JSON.stringify(lines)); updateBadge(); },
  add(id) {
    const lines = cart.get();
    const line = lines.find((l) => l.id === id);
    if (line) line.qty = Math.min(line.qty + 1, 20);
    else lines.push({ id, qty: 1 });
    cart.save(lines);
  },
  change(id, delta) {
    cart.save(cart.get().map((l) => (l.id === id ? { id, qty: Math.min(l.qty + delta, 20) } : l)).filter((l) => l.qty > 0));
  },
};

function updateBadge() {
  const badge = $('#cart-count');
  if (badge) badge.textContent = cart.get().reduce((s, l) => s + l.qty, 0);
}

// Only allow redirects to pages on this site.
function nextPage() {
  const next = new URLSearchParams(location.search).get('next') || '';
  return /^\/[a-z]/.test(next) ? next : '/';
}
const goSignIn = () => { location.href = '/account?next=' + encodeURIComponent(location.pathname + location.search); };

const me = api('/api/me').catch(() => null);

(async function layout() {
  const here = location.pathname.replace(/\.html$/, '');
  const link = (href, label) => `<a href="${href}"${here === href.split('?')[0] ? ' aria-current="page"' : ''}>${label}</a>`;
  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `<div class="wrap"><a class="logo" href="/">Fresh Fare</a><nav>
    ${link('/', 'Home')}${link('/restaurants', 'Restaurants')}${link('/booking', 'Book a table')}
    ${link('/cart', 'Cart <span class="badge" id="cart-count">0</span>')}<span id="user-links"></span></nav></div>`;
  document.body.prepend(header);
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `<div class="wrap"><p><a href="/about">About</a><a href="/about#contact">Contact</a><a href="/about#privacy">Privacy</a><a href="/about#terms">Terms</a></p>
    <p>5th Cross, S.G. Palya, Bangalore, Karnataka · <a href="mailto:info@freshfare.com">info@freshfare.com</a></p>
    <p>&copy; ${new Date().getFullYear()} Fresh Fare</p></div>`;
  document.body.append(footer);
  updateBadge();

  const user = await me;
  const box = $('#user-links', header);
  box.style.display = 'contents';
  box.innerHTML = user
    ? `${link('/orders', 'My orders')}${user.is_admin ? link('/admin', 'Admin') : ''}<a href="#" id="signout">Sign out (${esc(user.name.split(' ')[0])})</a>`
    : link('/account', 'Sign in');
  $('#signout')?.addEventListener('click', async (e) => {
    e.preventDefault();
    await api('/api/signout', {});
    location.href = '/';
  });
})();

function restaurantCard(r) {
  return `<a class="card" href="/restaurant?id=${r.id}"><img src="/images/${esc(r.image)}" alt="" loading="lazy">
    <div class="body"><h3>${esc(r.name)}</h3><p>★ ${r.rating} · ${esc(r.area)}</p><p>${esc(r.cuisines)}</p>
    ${r.offer_pct ? `<p class="offer">${r.offer_pct}% off up to ${rupees(r.offer_max)}</p>` : ''}</div></a>`;
}

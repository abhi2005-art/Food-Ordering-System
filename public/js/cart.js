const form = $('#order');

async function render() {
  const lines = cart.get();
  $('#empty').hidden = lines.length > 0;
  $('#checkout').hidden = lines.length === 0;
  if (!lines.length) return;
  let q;
  try {
    q = await api('/api/quote', { items: lines });
  } catch (err) {
    // Drop items that were removed from the menu, then try again.
    const available = new Set((await api('/api/menu')).map((i) => i.id));
    const kept = lines.filter((l) => available.has(l.id));
    if (kept.length === lines.length) throw err;
    cart.save(kept);
    toast('Some items are no longer available and were removed.', true);
    return render();
  }
  $('#lines').innerHTML = q.items.map((i) => `<div class="line"><img src="/images/${esc(i.image)}" alt="">
    <div class="grow"><strong>${esc(i.name)}</strong><br><small>${esc(i.restaurant)} · ${rupees(i.price)}</small></div>
    <span><button class="light" data-id="${i.id}" data-delta="-1" aria-label="Remove one">−</button> ${i.qty}
    <button class="light" data-id="${i.id}" data-delta="1" aria-label="Add one">+</button></span>
    <strong>${rupees(i.price * i.qty)}</strong>
    <button class="danger" data-id="${i.id}" data-delta="-${i.qty}">Remove</button></div>`).join('');
  const row = (label, value, cls = '') => `<div class="${cls}"><span>${label}</span><span>${value}</span></div>`;
  $('#totals').innerHTML = '<h2>Bill</h2>' + row('Items', rupees(q.subtotal))
    + (q.discount ? row('Restaurant offer', '− ' + rupees(q.discount)) : '')
    + row('Delivery', q.delivery_fee ? rupees(q.delivery_fee) : 'Free') + row('GST (5%)', rupees(q.tax))
    + row('To pay', rupees(q.total), 'grand') + (q.delivery_fee ? '<p><small>Free delivery on orders of ₹499 or more.</small></p>' : '');
}

$('#lines').addEventListener('click', (e) => {
  const { id, delta } = e.target.dataset;
  if (id) { cart.change(Number(id), Number(delta)); render(); }
});

// Drawing pad
const canvas = $('#doodle');
const ctx = canvas.getContext('2d');
let drawing = false;
let drawn = false;
ctx.lineWidth = 2.5;
ctx.lineCap = 'round';
const point = (e) => {
  const box = canvas.getBoundingClientRect();
  return [(e.clientX - box.left) * (canvas.width / box.width), (e.clientY - box.top) * (canvas.height / box.height)];
};
canvas.addEventListener('pointerdown', (e) => { drawing = true; canvas.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.moveTo(...point(e)); });
canvas.addEventListener('pointermove', (e) => { if (drawing) { drawn = true; ctx.lineTo(...point(e)); ctx.stroke(); } });
['pointerup', 'pointercancel'].forEach((n) => canvas.addEventListener(n, () => { drawing = false; }));
$('#clear-doodle').addEventListener('click', () => { ctx.clearRect(0, 0, canvas.width, canvas.height); drawn = false; });

// Location: needs an internet connection for the map and address lookup.
const loadAsset = (tag, props) => new Promise((resolve, reject) => {
  const el = Object.assign(document.createElement(tag), props, { onload: resolve, onerror: () => reject(new Error('Map could not load.')) });
  document.head.append(el);
});
let map, marker;
$('#locate').addEventListener('click', () => {
  if (!navigator.geolocation) return toast('Your browser does not support location.', true);
  toast('Finding your location…');
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    const spot = [coords.latitude, coords.longitude];
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${spot[0]}&lon=${spot[1]}`);
      const { display_name, address = {} } = await res.json();
      if (display_name) form.address.value = display_name.slice(0, 300);
      form.city.value = address.city || address.town || address.village || form.city.value;
      if (/^\d{6}$/.test(address.postcode)) form.pincode.value = address.postcode;
    } catch { toast('Could not look up the address. Please type it.', true); }
    if (!window.L) {
      await loadAsset('link', { rel: 'stylesheet', href: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css' });
      await loadAsset('script', { src: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js' });
    }
    $('#map').hidden = false;
    if (!map) {
      map = L.map('map').setView(spot, 17);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
      marker = L.marker(spot).addTo(map);
    } else { map.setView(spot, 17); marker.setLatLng(spot); }
  }, () => toast('Location permission was denied. Please type your address.', true), { timeout: 10000 });
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!(await me)) return goSignIn();
  $('#place').disabled = true;
  try {
    const order = await api('/api/orders', { ...formData(form), items: cart.get(), doodle: drawn ? canvas.toDataURL('image/png') : '' });
    cart.save([]);
    location.href = `/orders?placed=${order.id}`;
  } catch (err) {
    toast(err.message, true);
    $('#place').disabled = false;
  }
});

me.then((user) => {
  if (user) form.elements.name.value = user.name;
  else {
    // Send guests to sign in straight away, before they fill the whole form.
    $('#place').textContent = 'Sign in to place order';
    $('#place').type = 'button';
    $('#place').addEventListener('click', goSignIn);
  }
});
render();

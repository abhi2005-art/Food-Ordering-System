const table = (heads, rows) => rows.length
  ? `<table><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`
  : '<p>Nothing yet.</p>';
const STATUSES = ['placed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];

async function load() {
  const d = await api('/api/admin/overview');
  $('#stats').textContent = `${d.stats.orders} orders · ${rupees(d.stats.sales)} in sales (cancelled orders excluded)`;
  $('#orders').innerHTML = table(['#', 'Customer', 'Items', 'Total', 'Status'], d.orders.map((o) => [
    o.id,
    `${esc(o.name)}<br>${esc(o.phone)}<br>${esc(o.address)}, ${esc(o.city)} ${esc(o.pincode)}`,
    o.items.map((i) => `${i.qty} × ${esc(i.name)}`).join('<br>') + (o.instructions ? `<br><em>${esc(o.instructions)}</em>` : '')
      + (o.doodle ? `<br><img src="${esc(o.doodle)}" alt="Customer drawing" width="160">` : ''),
    rupees(o.total),
    `<select data-order="${o.id}" aria-label="Status of order ${o.id}">${STATUSES.map((s) => `<option value="${s}"${s === o.status ? ' selected' : ''}>${s.replaceAll('_', ' ')}</option>`).join('')}</select>`,
  ]));
  $('#bookings').innerHTML = table(['Customer', 'Restaurant', 'When', 'Guests', 'Phone', 'Status'],
    d.bookings.map((b) => [esc(b.customer), esc(b.restaurant), `${b.date} ${b.time}`, b.guests, esc(b.phone), b.status]));
  $('#messages').innerHTML = table(['From', 'Contact', 'Message'], d.messages.map((m) => [esc(m.name), `${esc(m.email)}<br>${esc(m.phone)}`, esc(m.message)]));
  $('#items').innerHTML = table(['Restaurant', 'Dish', 'Price (₹)', 'On menu', ''], d.items.map((i) => [
    esc(i.restaurant), esc(i.name), `<input type="number" min="1" value="${i.price}" id="price-${i.id}" aria-label="Price">`,
    `<input type="checkbox" id="on-${i.id}"${i.available ? ' checked' : ''} aria-label="On menu">`, `<button data-save="${i.id}">Save</button>`,
  ]));
  const select = $('[name=restaurant_id]');
  if (!select.options.length) select.innerHTML = d.restaurants.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join('');
}

document.addEventListener('change', async (e) => {
  const id = e.target.dataset.order;
  if (!id) return;
  await api(`/api/admin/orders/${id}/status`, { status: e.target.value });
  toast(`Order #${id} updated`);
});
document.addEventListener('click', async (e) => {
  const id = e.target.dataset.save;
  if (!id) return;
  await api(`/api/admin/items/${id}`, { price: Number($(`#price-${id}`).value), available: $(`#on-${id}`).checked });
  toast('Saved');
});
$('#add').addEventListener('submit', async (e) => {
  e.preventDefault();
  await api('/api/admin/items', { ...formData(e.target), veg: e.target.veg.checked });
  e.target.reset();
  toast('Dish added');
  load();
});
me.then((user) => {
  if (!user) return goSignIn();
  if (!user.is_admin) { $('#stats').textContent = 'This page is for admins only.'; $$('h2, .panel').forEach((el) => { el.hidden = true; }); return; }
  load();
});

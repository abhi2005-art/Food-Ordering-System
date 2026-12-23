const label = (s) => s.replaceAll('_', ' ');
async function load() {
  if (!(await me)) return goSignIn();
  const [orders, bookings] = await Promise.all([api('/api/orders'), api('/api/bookings')]);
  $('#orders').innerHTML = orders.map((o) => `<div class="panel"><div class="row"><h3>Order #${o.id}</h3><span class="status">${label(o.status)}</span></div>
    <p>${o.items.map((i) => `${i.qty} × ${esc(i.name)}`).join(', ')}</p>
    <p>${esc(o.address)}, ${esc(o.city)} ${esc(o.pincode)}</p>
    <div class="row"><strong>${rupees(o.total)}</strong><small>${new Date(o.created_at.replace(' ', 'T') + 'Z').toLocaleString('en-IN')}</small>
    ${o.status === 'placed' ? `<button class="danger" data-cancel="orders/${o.id}">Cancel order</button>` : ''}</div></div>`).join('')
    || '<p>No orders yet.</p>';
  $('#bookings').innerHTML = bookings.map((b) => `<div class="panel row"><span><strong>${esc(b.restaurant)}</strong> · ${b.date} at ${b.time} · ${b.guests} guest(s)</span>
    <span class="status">${b.status}</span>${b.status === 'booked' ? `<button class="danger" data-cancel="bookings/${b.id}">Cancel</button>` : ''}</div>`).join('')
    || '<p>No bookings yet. <a href="/booking">Book a table</a></p>';
}
document.addEventListener('click', async (e) => {
  const target = e.target.dataset.cancel;
  if (!target || !confirm('Cancel this?')) return;
  await api(`/api/${target}/cancel`, {});
  load();
});
const placed = Number(new URLSearchParams(location.search).get('placed'));
if (placed) { $('#placed').hidden = false; $('#placed').textContent = `Order #${placed} placed successfully. Pay cash on delivery.`; }
load();

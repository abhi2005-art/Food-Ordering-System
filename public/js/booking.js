const form = $('#form');
const now = new Date();
form.date.min = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
api('/api/restaurants').then((list) => {
  form.restaurant_id.innerHTML = list.map((r) => `<option value="${r.id}">${esc(r.name)} (${esc(r.area)})</option>`).join('');
});
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!(await me)) return goSignIn();
  await api('/api/bookings', formData(form));
  location.href = '/orders';
});

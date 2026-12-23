let items = [];
function render() {
  const q = $('#q').value.toLowerCase();
  const sorters = {
    low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating, new: (a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id,
  };
  const shown = items.filter((i) => i.name.toLowerCase().includes(q) && (!$('#veg').checked || i.veg));
  if ($('#sort').value) shown.sort(sorters[$('#sort').value]);
  $('#list').innerHTML = shown.map((i) => `<article class="card">
    <img src="/images/${esc(i.image)}" alt="${esc(i.name)}" loading="lazy">
    <div class="body"><h3><span class="${i.veg ? 'veg' : 'nonveg'}" title="${i.veg ? 'Veg' : 'Non-veg'}"></span>${esc(i.name)}</h3>
    <p>★ ${i.rating}</p><p>${esc(i.description)}</p>
    <div class="row"><strong>${rupees(i.price)}</strong>
    <span><button class="light" data-info="${i.id}">Details</button> <button class="yellow" data-add="${i.id}">Add</button></span></div></div></article>`).join('');
  $('#empty').hidden = shown.length > 0;
}

$('#list').addEventListener('click', (e) => {
  const { add, info } = e.target.dataset;
  const item = items.find((i) => i.id === Number(add || info));
  if (!item) return;
  if (add) { cart.add(item.id); toast(`${item.name} added to cart`); return; }
  const dialog = $('#details');
  dialog.innerHTML = `<img src="/images/${esc(item.image)}" alt=""><h2>${esc(item.name)}</h2><p>${esc(item.description)}</p>
    <h3>Nutrition and allergens</h3><p>${esc(item.nutrition || 'Not provided by the restaurant.')}</p>
    <form method="dialog"><button>Close</button></form>`;
  dialog.showModal();
});
['#q', '#sort', '#veg'].forEach((s) => $(s).addEventListener('input', render));

api(`/api/restaurants/${Number(new URLSearchParams(location.search).get('id'))}`).then((r) => {
  document.title = `${r.name} · Fresh Fare`;
  $('#name').textContent = r.name;
  $('#info').textContent = `★ ${r.rating} · ${r.cuisines} · ${r.area}` + (r.offer_pct ? ` · ${r.offer_pct}% off up to ${rupees(r.offer_max)}` : '');
  items = r.items;
  render();
}).catch((err) => { $('#name').textContent = err.message; });

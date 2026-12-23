const params = new URLSearchParams(location.search);
$('#q').value = params.get('q') || '';
$('#category').value = params.get('category') || '';
let latest = 0;
async function load() {
  const request = ++latest;
  const list = await api(`/api/restaurants?q=${encodeURIComponent($('#q').value)}&category=${$('#category').value}`);
  if (request !== latest) return; // a newer search has started
  $('#list').innerHTML = list.map(restaurantCard).join('');
  $('#empty').hidden = list.length > 0;
}
$('#q').addEventListener('input', load);
$('#category').addEventListener('change', load);
load();

const hour = new Date().getHours();
$('#greeting').textContent = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
api('/api/restaurants').then((list) => { $('#featured').innerHTML = list.slice(0, 4).map(restaurantCard).join(''); });
const slider = $('#slider');
setInterval(() => {
  const next = slider.scrollLeft + slider.clientWidth + 14;
  slider.scrollTo({ left: next >= slider.scrollWidth - 5 ? 0 : next, behavior: 'smooth' });
}, 4000);

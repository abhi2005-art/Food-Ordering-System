$('#form').addEventListener('submit', async (e) => {
  e.preventDefault();
  await api('/api/contact', formData(e.target));
  e.target.reset();
  toast('Thank you! Your message has been sent.');
});

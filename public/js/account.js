let creating = false;
$('#switch').addEventListener('click', () => {
  creating = !creating;
  $('#title').textContent = $('#submit').textContent = creating ? 'Create account' : 'Sign in';
  $('#switch').textContent = creating ? 'Have an account? Sign in' : 'New here? Create an account';
  $('#name-field').hidden = !creating;
  $('[name=name]').required = creating;
  $('[name=password]').autocomplete = creating ? 'new-password' : 'current-password';
});
$('#form').addEventListener('submit', async (e) => {
  e.preventDefault();
  await api(creating ? '/api/signup' : '/api/signin', formData(e.target));
  location.href = nextPage();
});

const form = document.querySelector('.volunteer form');
form.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(form);
  fields.set('Interests', fields.getAll('Interests').join(', '));
  const body = Array.from(fields, ([name, value]) =>
    value.trim() ? name + ': ' + value.trim() : ''
  ).filter(Boolean).join('\r\n');
  location.href = form.action + '?subject=Volunteer&body=' + encodeURIComponent(body);
});

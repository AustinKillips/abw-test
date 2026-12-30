(() => {
  const form = document.querySelector('.volunteer form');
  const submit = form.querySelector('button[type="submit"]');
  const note = form.querySelector('[data-form-note]');
  if (!form.elements.access_key.value.trim()) return;

  submit.disabled = false;
  note.textContent = 'You can also email';
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    submit.textContent = 'Sending…';
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form)
      });
      if (!response.ok || !(await response.json()).success) throw new Error();
      form.reset();
      submit.textContent = 'Sent';
      note.textContent = 'Thanks for volunteering! For follow-up, email';
    } catch {
      submit.disabled = false;
      submit.textContent = 'Try again';
      note.textContent = 'We couldn’t confirm your submission. Try again or email';
    }
  });
})();

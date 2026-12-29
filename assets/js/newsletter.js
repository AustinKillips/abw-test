(() => {
  const form = document.getElementById('newsletter-signup');
  const trigger = document.querySelector('.template-newsletter[aria-controls="newsletter-signup"]');
  const mobileTrigger = document.querySelector('.mobile-shop-links button');
  let opener = trigger;
  const email = form.elements.EMAIL;
  const error = document.getElementById('newsletter-error');

  function clearError() {
    error.hidden = true;
    email.removeAttribute('aria-invalid');
  }

  email.addEventListener('invalid', event => {
    event.preventDefault();
    error.textContent = email.validity.valueMissing
      ? 'Please enter your email address.'
      : 'Please enter a valid email address.';
    error.hidden = false;
    email.setAttribute('aria-invalid', 'true');
    email.focus();
  });
  email.addEventListener('input', clearError);

  const left = document.querySelector('.home-template .template-left');
  if (left) {
    const socials = left.querySelector('.template-socials');
    const right = trigger.parentElement;
    const rightDonate = right.querySelector('.rail-donate');
    const desktop = matchMedia('(min-width:621px)');
    function arrangeSidebar() {
      const focused = document.activeElement;
      if (desktop.matches) {
        left.querySelector('.sidebar-smile').before(trigger, form, socials);
      } else {
        rightDonate.before(trigger, form, socials);
      }
      if (focused !== document.body) focused?.focus({preventScroll:true});
    }
    arrangeSidebar();
    desktop.addEventListener('change', arrangeSidebar);
  }

  function toggle(open) {
    clearError();
    trigger.hidden = open;
    trigger.setAttribute('aria-expanded', String(open));
    form.hidden = !open;
    mobileTrigger?.setAttribute('aria-expanded', String(open));
    (open ? email : opener).focus();
  }

  for (const button of [trigger, mobileTrigger]) {
    button?.addEventListener('click', () => {
      opener = button;
      toggle(true);
    });
  }
  form.querySelector('[type=button]').addEventListener('click', () => toggle(false));
  form.addEventListener('keydown', event => {
    if (event.key === 'Escape') toggle(false);
  });
})();

(() => {
  const greeting = document.querySelector('.sidebar-smile');
  greeting.addEventListener('click', () => {
    greeting.setAttribute('aria-pressed', String(greeting.getAttribute('aria-pressed') !== 'true'));
  });

  const hoursToggle = document.querySelector('.hours-toggle');
  hoursToggle.hidden = false;
  document.getElementById('weekly-hours').addEventListener('click', () => {
    if (hoursToggle.getAttribute('aria-expanded') === 'true') hoursToggle.click();
  });
  hoursToggle.addEventListener('click', () => {
    const expanded = hoursToggle.getAttribute('aria-expanded') === 'true';
    hoursToggle.setAttribute('aria-expanded', String(!expanded));
    if (expanded) hoursToggle.removeAttribute('aria-label');
    else hoursToggle.setAttribute('aria-label', 'Hide hours');
  });

  const panel = document.querySelector('.shop-live');
  const address = document.querySelector('.shop-address');
  const hours = document.querySelector('.shop-hours');
  const desktop = matchMedia('(min-width: 621px)');
  function placeAddress() {
    if (desktop.matches) panel.after(address);
    else hours.append(address);
  }
  placeAddress();
  desktop.addEventListener('change', placeAddress);

  const clock = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric', hourCycle: 'h23'
  });

  const toggle = document.createElement('button');
  toggle.type = 'button';
  const smile = document.createElement('span');
  smile.className = 'smile';
  smile.textContent = '=)';
  smile.setAttribute('aria-hidden', 'true');
  const inactive = document.createElement('span');
  inactive.className = 'shop-inactive';
  inactive.setAttribute('aria-hidden', 'true');
  const active = document.createElement('mark');
  let isOpen;
  let current;
  let next;
  function showNext(enabled) {
    if (enabled) {
      toggle.replaceChildren(next + ' ', smile);
    } else {
      inactive.textContent = isOpen ? 'closed' : 'open';
      active.textContent = isOpen ? 'open' : 'closed';
      toggle.replaceChildren(inactive, ' ', active, ' today');
    }
    toggle.setAttribute('aria-pressed', String(enabled));
    panel.toggleAttribute('data-long', enabled);
  }
  toggle.addEventListener('click', () => showNext(toggle.getAttribute('aria-pressed') !== 'true'));

  function update() {
    const { weekday, hour } = Object.fromEntries(
      clock.formatToParts(new Date()).map(({ type, value }) => [type, value])
    );
    const shopDay = ['Wed', 'Thu', 'Fri', 'Sat'].includes(weekday);
    const open = shopDay && hour >= 11 && hour < 19;
    const status = !shopDay ? 'Closed today'
      : open ? 'Open until 7pm'
      : hour < 11 ? 'Opens today at 11am' : 'Closed for the day';
    const opening = open || (shopDay && hour < 11) ? status : ['Tue', 'Wed', 'Thu', 'Fri'].includes(weekday)
      ? 'open tomorrow' : 'open this wednesday';
    if (current === status && next === opening) return;
    isOpen = open;
    current = status;
    next = opening;
    showNext(false);
    panel.replaceChildren(toggle);
    panel.hidden = false;
  }

  update();
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pageshow', update);
  setInterval(update, 10000);
})();

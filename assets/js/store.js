const announcement = document.querySelector('.store-announcement');
const messages = Array.from(announcement.children);
announcement.addEventListener('click', () => {
  const current = messages.findIndex(message => !message.hidden);
  messages[current].hidden = true;
  messages[(current + 1) % messages.length].hidden = false;
});

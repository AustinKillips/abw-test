// Match the closed FAQ to the calendar without stretching expanded answers.
const calendar = document.querySelector('.calendar-collapsible');
const faq = document.querySelector('.faq-grid');
if (calendar && faq) {
  const update = () => {
    faq.style.setProperty('--closed-faq-height', `${calendar.getBoundingClientRect().height}px`);
  };
  new ResizeObserver(update).observe(calendar);
  update();
}

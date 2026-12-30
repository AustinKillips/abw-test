const gritFestIllustration = new URL('assets/images/web/grit-honey.webp', new URL('../../', document.currentScript.src)).href;

// Anchor the weekend on October's second Saturday in Fayetteville (CDT).
function gritFestForYear(year) {
  const saturday = 8 + (6 - new Date(Date.UTC(year, 9, 1)).getUTCDay());
  const days = [-1, 0, 1].map(offset => year + '-10-' + String(saturday + offset).padStart(2, '0'));
  return {
    id: 'grit-fest-' + year, title: 'Grit Fest', type: 'Festival',
    image: gritFestIllustration,
    summary: 'Community bike camp with workshops, rides, and a community dinner.',
    days, start: days[0] + 'T00:00:00-05:00', end: days[2] + 'T23:59:59.999-05:00',
    displayDate: 'Oct ' + (saturday - 1) + '–' + (saturday + 1) + ', ' + year,
    displayTime: 'Friday–Sunday, all day'
  };
}

function nextGritFest(now = Date.now()) {
  const year = new Date(now).getUTCFullYear();
  const fest = gritFestForYear(year);
  return now > Date.parse(fest.end) ? gritFestForYear(year + 1) : fest;
}

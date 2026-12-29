(function(){
  var siteRoot = new URL('../../', document.currentScript.src);
  var section = document.querySelector('.template-events');
  if (!section) return;

  var stamp = document.querySelector('.template-events__festival');
  var draftKey = 'abw-event-drafts-v1';

  function browserEvents(){
    try {
      var saved = JSON.parse(localStorage.getItem(draftKey));
      return Array.isArray(saved) ? saved : null;
    } catch (_) {
      return null;
    }
  }

  function nextEvents(events){
    var now = Date.now();
    return events.filter(function(event){
      return event && event.status !== 'draft' && Number.isFinite(Date.parse(event.start)) &&
        Date.parse(event.end || event.start) >= now;
    }).sort(function(a, b){
      return Date.parse(a.start) - Date.parse(b.start);
    }).slice(0, 3);
  }

  function render(events){
    section.querySelectorAll('a').forEach(function(link){ link.remove(); });
    section.querySelectorAll('.template-events__empty').forEach(function(item){ item.remove(); });
    var upcoming = nextEvents(events);
    var fest = nextGritFest();
    var position = upcoming.findIndex(function(event){ return Date.parse(event.start) > Date.parse(fest.start); });
    upcoming.splice(position < 0 ? upcoming.length : position, 0, fest);
    upcoming.forEach(function(event){
      if (event === fest) {
        var range = stamp.querySelector('time') || document.createElement('time');
        range.dateTime = fest.days[0];
        range.textContent = fest.displayDate;
        stamp.setAttribute('aria-label', 'Grit Fest, ' + fest.displayDate + ', All Weekend');
        stamp.querySelector('small').before(range);
        section.appendChild(stamp);
        return;
      }
      var link = document.createElement('a');
      var name = document.createElement('span');
      var date = document.createElement('time');
      var id = String(event.id || event.title || 'event').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      link.href = new URL('events/#' + id, siteRoot).href;
      name.textContent = event.title || 'Untitled event';
      date.dateTime = event.start;
      date.textContent = [event.displayDate, event.displayTime].filter(Boolean).join(' · ');
      link.append(name, date);
      section.appendChild(link);
    });
  }

  function loadEvents(){
    var saved = browserEvents();
    if (saved) {
      render(saved);
      return;
    }
    fetch(new URL('assets/data/events.json?v=20261210-1', siteRoot), { cache: 'no-store' })
      .then(function(response){
        if (!response.ok) throw new Error('Unable to load events');
        return response.json();
      })
      .then(function(events){ render(browserEvents() || events); })
      .catch(function(){ /* Keep the static event links as a fallback. */ });
  }

  window.addEventListener('storage', function(event){
    if (event.key === draftKey || event.key === null) loadEvents();
  });
  window.addEventListener('focus', loadEvents);
  loadEvents();
})();

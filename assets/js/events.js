(function(){
  var list = document.querySelector('[data-events-list]');
  var calendar = document.querySelector('[data-events-calendar]');


  var monthNames = [
    'January','February','March','April','May','June',
    'July','August','September','October','November','December'
  ];
  var dayNames = ['mon','tues','wed','thurs','fri','sat','sun'];
  var calendarPanel = calendar && calendar.closest('details');
  var visibleEvents = [];
  var allEvents = [];
  var activeFilter = "all";
  var visibleMonth = null;
  var draftKey = 'abw-event-drafts-v1';

  function browserEvents(){
    try {
      var saved = JSON.parse(localStorage.getItem(draftKey));
      return Array.isArray(saved) ? saved : null;
    } catch (_) {
      return null;
    }
  }

  function pad(value){
    return String(value).padStart(2, '0');
  }

  function toSlug(value){
    return String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'event';
  }

  function escapeHtml(value){
    return String(value || '').replace(/[&<>"']/g, function(char){
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[char];
    });
  }

  function escapeAttr(value){
    return escapeHtml(value).replace(/`/g, '&#96;');
  }

  function parseDate(value){
    var date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function formatGoogleDate(value){
    var date = parseDate(value);
    if (!date) return '';
    return date.getUTCFullYear() + pad(date.getUTCMonth() + 1) + pad(date.getUTCDate()) +
      'T' + pad(date.getUTCHours()) + pad(date.getUTCMinutes()) + pad(date.getUTCSeconds()) + 'Z';
  }

  function googleCalendarUrl(event){
    var params = new URLSearchParams({
      action: 'TEMPLATE',
      text: event.title || 'All Bikes Welcome event',
      dates: formatGoogleDate(event.start) + '/' + formatGoogleDate(event.end || event.start),
      details: event.summary || '',
      location: event.location || ''
    });

    return 'https://www.google.com/calendar/render?' + params.toString();
  }

  function icsUrl(event){
    var uid = (event.id || toSlug(event.title)) + '@allbikeswelcome.org';
    var lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//All Bikes Welcome//Events//EN',
      'BEGIN:VEVENT',
      'UID:' + uid,
      'DTSTAMP:' + formatGoogleDate(new Date().toISOString()),
      'DTSTART:' + formatGoogleDate(event.start),
      'DTEND:' + formatGoogleDate(event.end || event.start),
      'SUMMARY:' + (event.title || 'All Bikes Welcome event'),
      'DESCRIPTION:' + (event.summary || ''),
      'LOCATION:' + (event.location || ''),
      'END:VEVENT',
      'END:VCALENDAR'
    ];
    var file = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
    return URL.createObjectURL(file);
  }

  function publishedEvents(events){
    var now = Date.now();
    return events
      .filter(function(event){ return event.status !== 'draft'; })
      .sort(function(a, b){
        var aTime = new Date(a.start).getTime();
        var bTime = new Date(b.start).getTime();
        var aUpcoming = new Date(a.end || a.start).getTime() >= now;
        var bUpcoming = new Date(b.end || b.start).getTime() >= now;
        if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;
        return aUpcoming ? aTime - bTime : bTime - aTime;
      });
  }

  function metaItem(label, value, mapLink){
    if (!value) return '';
    var content = escapeHtml(value);
    if (mapLink) {
      var apple = /Macintosh|iPhone|iPad|iPod/.test(navigator.userAgent);
      var base = apple ? 'https://maps.apple.com/?q=' : 'https://www.google.com/maps/search/?api=1&query=';
      content = '<a target="_blank" rel="noopener noreferrer" href="' + escapeAttr(base + encodeURIComponent(value)) + '">' + content + '</a>';
    }
    var term = label === 'Location'
      ? '<span class="location-full">Location</span><span class="location-short">Where</span>'
      : escapeHtml(label);
    return '<div><dt>' + term + '</dt><dd>' + content + '</dd></div>';
  }

  function eventDescription(event){
    return (event.summary || '').trim() || 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';
  }

  function calendarPreview(event){
    return [
      '<span class="calendar-event-preview" aria-hidden="true">',
      '  <span class="calendar-event-preview__text">',
      '    <span class="calendar-event-preview__title">' + escapeHtml(event.title || 'Event') + '</span>',
      event.location ? '    <span class="calendar-event-preview__place">@ ' + escapeHtml(event.location) + '</span>' : '',
      '    <span class="calendar-event-preview__time">' + escapeHtml(event.displayTime || '') + '</span>',
      '    <span class="calendar-event-preview__description">' + escapeHtml(eventDescription(event)) + '</span>',
      '  </span>',
      '</span>'
    ].join('');
  }

  function eventDetailItems(event){
    var tags = [event.type].concat(event.tags || []).join(' ').toLowerCase();
    var isWorkshop = /\b(workshop|clinic)\b/.test(tags);
    var distinctEnd = event.endLocation && event.endLocation.trim().toLowerCase() !== (event.location || '').trim().toLowerCase();
    var levels = ['open', 'beginner', 'intermediate', 'advanced'];
    var level = String(event.difficulty || '').toLowerCase();
    if (levels.indexOf(level) === -1) level = '';
    return [
      metaItem(distinctEnd ? 'Start' : 'Location', event.location, true),
      distinctEnd ? metaItem('End', event.endLocation, true) : '',
      level ? metaItem('Difficulty', level.charAt(0).toUpperCase() + level.slice(1)) : '',
      isWorkshop ? '' : metaItem('Distance/Elevation', [event.distance, event.elevation].filter(Boolean).join(' / ')),
      isWorkshop ? '' : metaItem('Average Pace', event.pace),
      metaItem('Appropriate Bike', event.bike),
      metaItem('Participant Expectations', event.expectations || event.capacity)
    ].join('');
  }

  function eventCard(event){
    var id = toSlug(event.id || event.title + '-' + event.start);
    var image = event.image || '../assets/images/community-bike-shop.png';
    var googleUrl = googleCalendarUrl(event);
    var icsDownload = toSlug(event.title) + '.ics';
    var heading = event.title === 'Grit Fest'
      ? '<h3 aria-label="Grit Fest"><strong class="fest-mark"><b>G<i>R</i>i<i>T</i></b> <b>F<i>E</i>S<i>T</i></b></strong></h3>'
      : '<h3>' + escapeHtml(event.title || 'Untitled event') + '</h3>';

    return [
      '<li id="' + escapeAttr(id) + '" class="event-card">',
      '  <div class="event-card__image" style="background-image:url(\'' + escapeAttr(image) + '\');"><span class="event-card__category">' + escapeHtml(event.type || 'ride') + '</span></div>',
      '  <div class="event-card__content">',
      '    <div class="event-card__heading">',
      heading,
      '      <p class="event-card__date"><strong>Date:</strong> ' + escapeHtml(event.displayDate) + '</p>',
      '    </div>',
      '    <div class="event-card__time-row"><strong>Time:</strong> ',
      '      <time class="event-card__time" datetime="' + escapeAttr(event.start) + '">' + escapeHtml(event.displayTime) + '</time>',
      '    </div>',
      '    <div class="event-card__actions">',
      '      <a aria-label="Google Calendar: add ' + escapeAttr(event.title) + ' (opens in a new tab)" href="' + escapeAttr(googleUrl) + '" target="_blank" rel="noopener noreferrer"><span class="calendar-full">Google Calendar</span><span class="calendar-short">GCal</span></a>',
      '      <a aria-label="ICS: download calendar file for ' + escapeAttr(event.title) + '" href="' + escapeAttr(event.ics || icsUrl(event)) + '" download="' + escapeAttr(icsDownload) + '">ICS</a>',
      '    </div>',
      '  </div>',
      '    <dl class="event-card__meta">',
      eventDetailItems(event),
      '    </dl>',
      '  <div class="event-card__summary-block"><p class="event-card__summary">' + escapeHtml(eventDescription(event)) + '</p></div>',
      '</li>'
    ].join('');
  }

  function matchesCategory(event, category){
    if (category === 'all') return true;
    var tags = [event.type].concat(event.tags || []).join(' ').toLowerCase();
    if (category === 'rides') return /\brides?\b/.test(tags);
    if (category === 'workshops') return /\b(workshops?|clinics?)\b/.test(tags);
    if (category === 'open-stand') return /open[ -](shop|stand)|community[ -]stand/.test(tags);
    if (category === 'volunteer') return /volunteer/.test(tags);
    return false;
  }

  function isUpcoming(event){
    return Date.parse(event.end || event.start) >= Date.now();
  }

  function applyFilter(){
    visibleEvents = allEvents.filter(function(event){return matchesCategory(event, activeFilter);});
    var upcoming = visibleEvents.filter(isUpcoming);
    renderList(upcoming);
    if (!calendarPanel || calendarPanel.open) renderCalendar(visibleEvents, visibleMonth);
    var status = document.querySelector('[data-filter-status]');
    if (status) status.textContent = upcoming.length + (upcoming.length === 1 ? ' event' : ' events') + ' shown';
  }

  function renderList(events){
    if (!list) return;
    if (!events.length) {
      list.innerHTML = '<li class="event-empty">No upcoming events match this filter.</li>';
      return;
    }

    list.innerHTML = events.map(eventCard).join('');
  }


  function eventsByDate(events){
    return events.reduce(function(index, event){
      var match = /^\d{4}-\d{2}-\d{2}/.exec(event.start || '');
      if (!match) return index;
      var key = match[0];
      index[key] = index[key] || [];
      index[key].push(event);
      return index;
    }, {});
  }

  function renderCalendar(events, requestedMonth){
    if (!calendar) return;

    var month = requestedMonth || new Date();
    visibleMonth = new Date(month.getFullYear(), month.getMonth(), 1);
    var year = visibleMonth.getFullYear();
    var monthIndex = visibleMonth.getMonth();
    var byDate = eventsByDate(events);
    var fest = gritFestForYear(year);
    // Preserve historic festival records and show all three days of each recurrence.
    if (monthIndex === 9 && year >= 2027 && matchesCategory(fest, activeFilter)) {
      fest.days.forEach(function(key){
        if (!byDate[key]) byDate[key] = [fest];
      });
    }
    var today = new Date();
    var firstWeekday = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
    var daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    var previousMonthDays = new Date(year, monthIndex, 0).getDate();
    var cells = [];

    function todayClass(dayValue){
      return today.getFullYear() === year && today.getMonth() === monthIndex && today.getDate() === dayValue ? ' day--today' : '';
    }

    for (var i = firstWeekday - 1; i >= 0; i -= 1) {
      cells.push('<div class="day day--empty">' + (previousMonthDays - i) + '</div>');
    }

    for (var day = 1; day <= daysInMonth; day += 1) {
      var key = year + '-' + pad(monthIndex + 1) + '-' + pad(day);
      var dateEvents = byDate[key] || [];
      if (dateEvents.length) {
        var thumb = dateEvents[0].image ? '<img class="calendar-thumb" alt="" src="' + escapeAttr(dateEvents[0].image) + '">' : '';
        if (dateEvents[0].days) {
          cells.push('<a class="day day--active' + todayClass(day) + '" href="../grit-fest/" aria-label="Grit Fest on October ' + day + '">' + thumb + '<span class="day-number">' + day + '</span>' + calendarPreview(fest) + '</a>');
          continue;
        }
        if (!isUpcoming(dateEvents[0])) {
          var past = dateEvents[0];
          cells.push('<div class="day day--active' + todayClass(day) + '" tabindex="0" role="group" aria-label="' +
            escapeAttr([past.title, past.displayDate, past.displayTime, past.location].filter(Boolean).join(', ')) +
            '">' + thumb + '<span class="day-number">' + day + '</span>' + calendarPreview(past) + '</div>');
          continue;
        }
        cells.push('<a class="day day--active' + todayClass(day) + '" href="#' + escapeAttr(dateEvents[0].id || toSlug(dateEvents[0].title)) + '" aria-label="Jump to ' + escapeAttr(dateEvents[0].title) + ' on ' + monthNames[monthIndex] + ' ' + day + '">' + thumb + '<span class="day-number">' + day + '</span>' + calendarPreview(dateEvents[0]) + '</a>');
      } else {
        cells.push('<div class="day' + todayClass(day) + '">' + day + '</div>');
      }
    }

    while (cells.length % 7 !== 0) {
      cells.push('<div class="day day--empty">' + (cells.length % 7 + 1) + '</div>');
    }

    calendar.setAttribute('aria-label', monthNames[monthIndex] + ' ' + year + ' event calendar');
    calendar.innerHTML = [
      '<div class="calendar-figure">',
      '  <div class="calendar-panel">',
      '    <div class="calendar-month" role="group" aria-label="' + monthNames[monthIndex] + ' ' + year + '">',
      '      <button class="calendar-nav calendar-nav--prev" type="button" data-calendar-prev aria-label="Previous month"></button>',
      '      <span aria-hidden="true">' + monthNames[monthIndex].split('').map(function(letter){
        return '<b>' + letter + '</b>';
      }).join('') + '</span>',
      '      <button class="calendar-nav calendar-nav--next" type="button" data-calendar-next aria-label="Next month"></button>',
      '    </div>',
      '    <div class="calendar-days" aria-hidden="true">' + dayNames.map(function(day){ return '<span data-mobile="' + day.charAt(0).toLowerCase() + '">' + day + '</span>'; }).join('') + '</div>',
      '    <div class="calendar-grid">' + cells.join('') + '</div>',
      '  </div>',
      '</div>'
    ].join('');
    var todayCell = calendar.querySelector('.day--today');
    if (todayCell) {
      todayCell.setAttribute('aria-current', 'date');
      var number = todayCell.querySelector('.day-number');
      if (!number) {
        number = document.createElement('span');
        number.textContent = todayCell.textContent;
        todayCell.replaceChildren(number);
      }
      number.classList.add('today-date');
      var label = document.createElement('small');
      label.textContent = 'today';
      number.appendChild(label);
    }
  }


  // Build the month grid only when the native disclosure is visible.
  if (calendarPanel) calendarPanel.addEventListener('toggle', function(){
    if (calendarPanel.open) renderCalendar(visibleEvents, visibleMonth);
  });
  if (calendar) {
    calendar.addEventListener('click', function(event){
      var control = event.target.closest('[data-calendar-prev], [data-calendar-next]');
      if (!control || !visibleMonth) return;
      var direction = control.hasAttribute('data-calendar-next') ? 1 : -1;
      renderCalendar(visibleEvents, new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + direction, 1));
      calendar.querySelector(direction > 0 ? '[data-calendar-next]' : '[data-calendar-prev]').focus();
      var status = document.getElementById('month-status');
      if (status) status.textContent = calendar.querySelector('.calendar-month').getAttribute('aria-label');
    });
  }

  window.ABWEventCard = eventCard;
  if (!list && !calendar) return;

  var filters = document.querySelector('.event-filters');
  if (filters) filters.addEventListener('click', function(event){
    var button = event.target.closest('[data-event-filter]');
    if (!button) return;
    activeFilter = button.dataset.eventFilter;
    filters.querySelectorAll('button').forEach(function(item){item.setAttribute('aria-pressed', String(item === button));});
    applyFilter();
  });

  function showEvents(events){
    events = events.map(function(event){
      var item = Object.assign({}, event);
      ['image', 'ics'].forEach(function(key){
        if (item[key] && item[key].startsWith('/assets/')) item[key] = '..' + item[key];
      });
      return item;
    });
    allEvents = publishedEvents(events.concat(nextGritFest()));
    if (list) list.classList.remove('events-list--fallback');
    applyFilter();
  }

  function pruneFallback(){
    if (!list) return;
    list.querySelectorAll('[data-end]').forEach(function(card){
      if (!isUpcoming(card.dataset)) card.remove();
    });
  }

  function loadEvents(){
    pruneFallback();
    var saved = browserEvents();
    if (saved) {
      showEvents(saved);
      return;
    }
    fetch('../assets/data/events.json?v=20261210-1', { cache: 'no-store' })
      .then(function(response){
        if (!response.ok) throw new Error('Unable to load events');
        return response.json();
      })
      .then(function(events){ showEvents(browserEvents() || events); })
      .catch(function(){
        if (list) list.classList.add('events-list--fallback');
      });
  }

  window.addEventListener('storage', function(event){
    if (event.key === draftKey || event.key === null) loadEvents();
  });
  window.addEventListener('focus', loadEvents);
  loadEvents();
})();

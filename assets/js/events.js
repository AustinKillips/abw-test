(function(){
  var list = document.querySelector('[data-events-list]');
  var calendar = document.querySelector('[data-events-calendar]');
  if (!list && !calendar) return;

  var monthNames = [
    'January','February','March','April','May','June',
    'July','August','September','October','November','December'
  ];
  var dayNames = ['m','t','w','t','f','s','s'];
  var visibleEvents = [];
  var visibleMonth = null;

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
    return events
      .filter(function(event){ return event.status !== 'draft'; })
      .sort(function(a, b){
        return new Date(a.start).getTime() - new Date(b.start).getTime();
      });
  }

  function metaItem(label, value){
    if (!value) return '';
    return '<div><dt>' + escapeHtml(label) + '</dt><dd>' + escapeHtml(value) + '</dd></div>';
  }

  function calendarPreview(event){
    return [
      '<span class="calendar-event-preview" aria-hidden="true">',
      '  <span class="calendar-event-preview__text">',
      '    <span class="calendar-event-preview__title">' + escapeHtml(event.title || 'Event') + '</span>',
      '    <span class="calendar-event-preview__time">' + escapeHtml(event.displayTime || '') + '</span>',
      '    <span class="calendar-event-preview__place">' + escapeHtml(event.location || '') + '</span>',
      '  </span>',
      '</span>'
    ].join('');
  }

  function eventDetailItems(event){
    return [
      metaItem('Start Time', event.displayTime),
      metaItem('Start Location', event.location),
      metaItem('End location', event.endLocation || event.location),
      metaItem('Difficulty Level', event.difficulty || event.type),
      metaItem('Distance/Elevation', [event.distance, event.elevation].filter(Boolean).join(' / ')),
      metaItem('Average Pace', event.pace),
      metaItem('Appropriate Bike', event.bike || 'Any bike in good working order'),
      metaItem('Rider Expectations', event.expectations || event.capacity)
    ].join('');
  }

  function eventCard(event){
    var id = toSlug(event.id || event.title + '-' + event.start);
    var image = event.image || '/assets/images/community-bike-shop.png';
    var googleUrl = googleCalendarUrl(event);
    var icsDownload = toSlug(event.title) + '.ics';

    return [
      '<li id="' + escapeAttr(id) + '" class="event-card">',
      '  <div class="event-card__image" style="background-image:url(\'' + escapeAttr(image) + '\');"></div>',
      '  <div class="event-card__content">',
      '    <div class="event-card__heading">',
      '      <h3>' + escapeHtml(event.title || 'Untitled event') + '</h3>',
      '      <p class="event-card__date">' + escapeHtml(event.displayDate) + '</p>',
      '    </div>',
      '    <div class="event-card__time-row">',
      '      <time class="event-card__time" datetime="' + escapeAttr(event.start) + '">' + escapeHtml(event.displayTime) + '</time>',
      '    </div>',
      '    <div class="event-card__actions">',
      '      <a href="' + escapeAttr(googleUrl) + '" target="_blank" rel="noopener noreferrer">Google Calendar</a>',
      '      <a href="' + escapeAttr(icsUrl(event)) + '" download="' + escapeAttr(icsDownload) + '">ICS</a>',
      '    </div>',
      '    <div class="event-card__summary-block">',
      '      <p class="event-card__summary-label">Ride Summary:</p>',
      '      <p class="event-card__summary">' + escapeHtml(event.summary) + '</p>',
      '    </div>',
      '    <dl class="event-card__meta">',
      eventDetailItems(event),
      '    </dl>',
      '  </div>',
      '</li>'
    ].join('');
  }

  function renderList(events){
    if (!list) return;
    if (!events.length) {
      list.innerHTML = '<li class="event-empty">No upcoming events are posted yet. Check back soon.</li>';
      return;
    }

    list.innerHTML = events.map(eventCard).join('');
  }

  function monthFromEvents(events){
    var first = events[0] ? parseDate(events[0].start) : new Date();
    return new Date(first.getFullYear(), first.getMonth(), 1);
  }

  function eventsByDate(events){
    return events.reduce(function(index, event){
      var date = parseDate(event.start);
      if (!date) return index;
      var key = date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
      index[key] = index[key] || [];
      index[key].push(event);
      return index;
    }, {});
  }

  function renderCalendar(events, requestedMonth){
    if (!calendar) return;

    var month = requestedMonth || monthFromEvents(events);
    visibleMonth = new Date(month.getFullYear(), month.getMonth(), 1);
    var year = visibleMonth.getFullYear();
    var monthIndex = visibleMonth.getMonth();
    var byDate = eventsByDate(events);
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
        cells.push('<a class="day day--active' + todayClass(day) + '" href="#' + escapeAttr(dateEvents[0].id || toSlug(dateEvents[0].title)) + '" aria-label="Jump to ' + escapeAttr(dateEvents[0].title) + ' on ' + monthNames[monthIndex] + ' ' + day + '"><span class="day-number">' + day + '</span>' + calendarPreview(dateEvents[0]) + '</a>');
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
      '    <div class="calendar-month" aria-label="' + monthNames[monthIndex] + ' ' + year + '">',
      '      <button class="calendar-nav calendar-nav--prev" type="button" data-calendar-prev aria-label="Previous month">‹</button>',
      '      <span>' + monthNames[monthIndex] + ' ' + year + '</span>',
      '      <button class="calendar-nav calendar-nav--next" type="button" data-calendar-next aria-label="Next month">›</button>',
      '    </div>',
      '    <div class="calendar-days" aria-hidden="true">' + dayNames.map(function(day){ return '<span data-mobile="' + day.charAt(0).toLowerCase() + '">' + day + '</span>'; }).join('') + '</div>',
      '    <div class="calendar-grid">' + cells.join('') + '</div>',
      '  </div>',
      '</div>'
    ].join('');
  }


  if (calendar) {
    calendar.addEventListener('click', function(event){
      var control = event.target.closest('[data-calendar-prev], [data-calendar-next]');
      if (!control || !visibleMonth) return;
      var direction = control.hasAttribute('data-calendar-next') ? 1 : -1;
      renderCalendar(visibleEvents, new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + direction, 1));
    });
  }

  fetch('/assets/data/events.json')
    .then(function(response){
      if (!response.ok) throw new Error('Unable to load events');
      return response.json();
    })
    .then(function(events){
      visibleEvents = publishedEvents(events);
      renderCalendar(visibleEvents);
      renderList(visibleEvents);
    })
    .catch(function(){
      if (list) list.classList.add('events-list--fallback');
    });
})();

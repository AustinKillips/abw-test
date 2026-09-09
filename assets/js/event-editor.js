(function(){
  var list = document.querySelector('[data-editor-list]');
  var preview = document.querySelector('[data-editor-preview]');
  var status = document.querySelector('[data-editor-status]');
  var template = document.getElementById('event-editor-template');
  var events = [];

  if (!list || !template) return;

  function setStatus(message){
    if (status) status.textContent = message;
  }

  function toSlug(value){
    return String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'event';
  }

  function pad(value){
    return String(value).padStart(2, '0');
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

  function localValue(value){
    if (!value) return '';
    var date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
      'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  function isoFromLocal(value){
    if (!value) return '';
    var date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toISOString();
  }

  function normalizeEvent(event){
    var title = event.title || 'New event';
    var start = event.start || new Date().toISOString();
    return {
      id: event.id || toSlug(title + '-' + start.slice(0, 10)),
      title: title,
      type: event.type || '',
      summary: event.summary || '',
      start: start,
      end: event.end || start,
      displayDate: event.displayDate || '',
      displayTime: event.displayTime || '',
      location: event.location || '',
      capacity: event.capacity || '',
      distance: event.distance || '',
      elevation: event.elevation || '',
      pace: event.pace || '',
      image: event.image || '/assets/images/community-bike-shop.png',
      status: event.status || 'published'
    };
  }

  function sortedEvents(){
    return events.slice().sort(function(a, b){
      return new Date(a.start).getTime() - new Date(b.start).getTime();
    });
  }

  function eventFromCard(card, previous){
    var event = Object.assign({}, previous);
    card.querySelectorAll('input, textarea, select').forEach(function(field){
      if (field.name === 'start' || field.name === 'end') {
        event[field.name] = isoFromLocal(field.value);
      } else {
        event[field.name] = field.value.trim();
      }
    });
    event.id = toSlug((event.title || 'event') + '-' + (event.start || '').slice(0, 10));
    return normalizeEvent(event);
  }

  function fillCard(card, event){
    updateCardHeader(card, event);
    card.querySelectorAll('input, textarea, select').forEach(function(field){
      if (field.name === 'start' || field.name === 'end') {
        field.value = localValue(event[field.name]);
      } else {
        field.value = event[field.name] || '';
      }
    });
  }

  function updateCardHeader(card, event){
    card.querySelector('[data-card-title]').textContent = event.title || 'New event';
    card.querySelector('[data-card-meta]').textContent = [event.displayDate, event.type, event.status].filter(Boolean).join(' / ');
  }

  function renderPreview(){
    if (!preview) return;
    var first = sortedEvents().filter(function(event){ return event.status !== 'draft'; })[0];
    if (!first) {
      preview.innerHTML = '<p class="editor-empty">No published events to preview.</p>';
      return;
    }

    preview.innerHTML = [
      '<article class="event-card editor-preview-card">',
      '  <div class="event-card__image" style="background-image:url(\'' + escapeHtml(first.image) + '\');"></div>',
      '  <div class="event-card__content">',
      '    <div class="event-card__heading">',
      '      <p class="event-card__date">' + escapeHtml(first.displayDate) + '</p>',
      '      <h3>' + escapeHtml(first.title) + '</h3>',
      '    </div>',
      '    <p class="event-card__summary">' + escapeHtml(first.summary) + '</p>',
      '    <div class="event-card__time-row">',
      '      <span class="event-card__time-label">Time</span>',
      '      <time class="event-card__time">' + escapeHtml(first.displayTime) + '</time>',
      '    </div>',
      '  </div>',
      '</article>'
    ].join('');
  }

  function render(){
    list.innerHTML = '';
    events.forEach(function(event, index){
      var card = template.content.firstElementChild.cloneNode(true);
      card.dataset.index = String(index);
      fillCard(card, event);

      card.addEventListener('input', function(){
        events[index] = eventFromCard(card, events[index]);
        updateCardHeader(card, events[index]);
        renderPreview();
      });

      card.querySelector('[data-duplicate-event]').addEventListener('click', function(){
        var copy = normalizeEvent(Object.assign({}, events[index], {
          id: '',
          title: events[index].title + ' copy',
          status: 'draft'
        }));
        events.splice(index + 1, 0, copy);
        render();
        setStatus('Duplicated as a draft.');
      });

      card.querySelector('[data-remove-event]').addEventListener('click', function(){
        events.splice(index, 1);
        render();
        setStatus('Removed event from this draft.');
      });

      list.appendChild(card);
    });
    renderPreview();
  }

  function loadEvents(){
    fetch('/assets/data/events.json')
      .then(function(response){
        if (!response.ok) throw new Error('Could not load events.json');
        return response.json();
      })
      .then(function(data){
        events = data.map(normalizeEvent);
        render();
        setStatus('Loaded saved site events.');
      })
      .catch(function(error){
        events = [];
        render();
        setStatus(error.message + '. Start a new list or import a file.');
      });
  }

  function downloadEvents(){
    var file = new Blob([JSON.stringify(sortedEvents(), null, 2) + '\n'], { type: 'application/json' });
    var link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'events.json';
    link.click();
    URL.revokeObjectURL(link.href);
    setStatus('Exported events.json.');
  }

  document.querySelector('[data-add-event]').addEventListener('click', function(){
    events.unshift(normalizeEvent({
      title: 'New event',
      start: new Date().toISOString(),
      status: 'draft'
    }));
    render();
    setStatus('Added a draft event.');
  });

  document.querySelector('[data-export-events]').addEventListener('click', downloadEvents);
  document.querySelector('[data-reset-events]').addEventListener('click', loadEvents);

  document.querySelector('[data-import-events]').addEventListener('change', function(event){
    var file = event.target.files[0];
    if (!file) return;
    file.text().then(function(text){
      events = JSON.parse(text).map(normalizeEvent);
      render();
      setStatus('Imported ' + events.length + ' events.');
    }).catch(function(){
      setStatus('That file could not be imported.');
    });
  });

  loadEvents();
})();

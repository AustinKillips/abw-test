(function(){
  var list = document.querySelector('[data-editor-list]');
  var preview = document.querySelector('[data-editor-preview]');
  var status = document.querySelector('[data-editor-status]');
  var template = document.getElementById('event-editor-template');
  var events = [];
  var selectedIndex = 0;
  var draftKey = "abw-event-drafts-v1";
  var liveUrl = 'http://127.0.0.1:8766/api/events';
  var liveServer = null;
  var restoredDraft = false;
  var saveRevision = 0;
  var saving = false;
  var saveTimer;

  function saveDraft(){
    var browserSaved = true;
    try { localStorage.setItem(draftKey, JSON.stringify(events)); }
    catch (_) { browserSaved = false; }
    saveRevision += 1;
    if (liveServer === true) scheduleFileSave();
    else if (!browserSaved) setStatus('Browser storage is full. Export events.json to keep these changes.');
    else if (liveServer === false) setStatus('Updated in this browser. Export events.json to publish elsewhere.');
    else setStatus('Updating site preview…');
  }

  function scheduleFileSave(){
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveFile, 500);
  }

  function saveFile(){
    if (liveServer !== true || saving) return;
    saving = true;
    var revision = saveRevision;
    setStatus('Saving site events…');
    fetch(liveUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sortedEvents())
    }).then(function(response){
      if (!response.ok) throw new Error('Could not save site events');
      saving = false;
      if (saveRevision > revision) scheduleFileSave();
      else setStatus('Saved to site. Homepage and calendar are up to date.');
    }).catch(function(){
      saving = false;
      liveServer = false;
      setStatus('Updated in this browser. The local site save is unavailable; export events.json to publish.');
    });
  }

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
      endLocation: event.endLocation || '',
      difficulty: event.difficulty || 'open',
      bike: event.bike || '',
      expectations: event.expectations || '',
      tags: event.tags || [],
      distance: event.distance || '',
      elevation: event.elevation || '',
      pace: event.pace || '',
      image: event.image || '/assets/images/community-bike-shop.png',
      ics: event.ics || '',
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
      if (!field.name) return;
      if (field.name === 'start' || field.name === 'end') {
        if (field.value !== localValue(previous[field.name])) {
          event[field.name] = isoFromLocal(field.value);
        }
      } else {
        event[field.name] = field.value.trim();
      }
    });
    if (event.title !== previous.title || event.start !== previous.start) {
      event.id = toSlug((event.title || 'event') + '-' + card.querySelector('[name=start]').value.slice(0, 10));
    }
    if (['title', 'summary', 'start', 'end', 'location'].some(function(key){ return event[key] !== previous[key]; })) {
      event.ics = '';
    }
    return normalizeEvent(event);
  }

  function fillCard(card, event){
    updateCardHeader(card, event);
    card.querySelectorAll('input, textarea, select').forEach(function(field){
      if (!field.name) return;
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
    var selected = events[selectedIndex];
    var content = selected ? window.ABWEventCard(selected) : '<li>No events yet. Add an event to begin.</li>';
    preview.srcdoc = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/assets/css/grit.css?v=20260910-3"></head><body class="site-contained events-refresh"><section class="upcoming-events"><ul class="events-list">' + content + '</ul></section></body></html>';
  }

  function render(){
    list.innerHTML = '';
    events.forEach(function(event, index){
      var card = template.content.firstElementChild.cloneNode(true);
      card.dataset.index = String(index);
      fillCard(card, event);

      card.addEventListener('focusin', function(){ selectedIndex = index; renderPreview(); });
      card.querySelector('[data-upload-image]').addEventListener('change', function(e){
        var file = e.target.files[0];
        if (!file) return;
        if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 3 * 1024 * 1024) { setStatus('Choose a PNG, JPEG, or WebP under 3 MB.'); return; }
        var reader = new FileReader();
        reader.onload = function(){ events[index].image = reader.result; card.querySelector('[name=image]').value = reader.result; selectedIndex = index; saveDraft(); renderPreview(); };
        reader.readAsDataURL(file);
      });
      card.addEventListener('input', function(){
        selectedIndex = index;
        events[index] = eventFromCard(card, events[index]);
        saveDraft();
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
        selectedIndex = index + 1; saveDraft();
        render();
        setStatus('Duplicated as a draft.');
      });

      card.querySelector('[data-remove-event]').addEventListener('click', function(){
        events.splice(index, 1);
        selectedIndex = Math.max(0, index - 1); saveDraft();
        render();
        setStatus('Removed event from this draft.');
      });

      list.appendChild(card);
    });
    renderPreview();
  }

  function loadEvents(){
    fetch('/assets/data/events.json?v=20261210-1')
      .then(function(response){
        if (!response.ok) throw new Error('Could not load events.json');
        return response.json();
      })
      .then(function(data){
        events = data.map(normalizeEvent);
        selectedIndex = 0;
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
    selectedIndex = 0; saveDraft();
    render();
    setStatus('Added a draft event.');
  });

  document.querySelector('[data-export-events]').addEventListener('click', downloadEvents);
  document.querySelector('[data-reset-events]').addEventListener('click', function(){ if (confirm('Replace this browser draft with saved site events?')) { localStorage.removeItem(draftKey); loadEvents(); } });

  document.querySelector('[data-import-events]').addEventListener('change', function(event){
    var file = event.target.files[0];
    if (!file) return;
    file.text().then(function(text){
      var imported = JSON.parse(text);
      if (!Array.isArray(imported) || imported.some(function(item){return !item || typeof item !== "object";})) throw new Error("Invalid events");
      events = imported.map(normalizeEvent);
      selectedIndex = 0; saveDraft();
      render();
      setStatus('Imported ' + events.length + ' events.');
    }).catch(function(){
      setStatus('That file could not be imported.');
    });
  });

  try {
    var saved = JSON.parse(localStorage.getItem(draftKey));
    if (Array.isArray(saved)) { restoredDraft = true; events = saved.map(normalizeEvent); render(); setStatus("Restored this browser’s draft."); } else loadEvents();
  } catch (_) { loadEvents(); }

  fetch(liveUrl + '/status', { cache: 'no-store' })
    .then(function(response){ if (!response.ok) throw new Error('Live save unavailable'); return response.json(); })
    .then(function(result){
      liveServer = result.writable === true;
      if (liveServer && saveRevision) scheduleFileSave();
      else if (liveServer && restoredDraft) {
        setStatus('Restored your browser draft. Your next edit will save this list to the local site.');
        fetch('/assets/data/events.json?v=20261210-1', { cache: 'no-store' })
          .then(function(response){ return response.json(); })
          .then(function(siteEvents){
            if (saveRevision || !Array.isArray(siteEvents)) return;
            var draftIds = events.map(function(event){ return event.id; }).sort().join('|');
            var siteIds = siteEvents.map(function(event){ return event.id; }).sort().join('|');
            if (draftIds !== siteIds) setStatus('Browser draft: ' + events.length + ' events; saved site: ' + siteEvents.length + '. Your next edit will save this draft to the site.');
          }).catch(function(){});
      } else if (liveServer) setStatus('Edits save to the local site automatically.');
    })
    .catch(function(){
      liveServer = false;
      setStatus('Edits update this browser immediately. Export events.json to publish elsewhere.');
    });
})();

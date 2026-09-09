document.addEventListener('DOMContentLoaded', function(){
  function hashHeading(text){
    var total = 0;
    Array.from(text.toLowerCase()).forEach(function(char, index){
      total += char.charCodeAt(0) * (index + 1) * 13;
    });
    return total;
  }

  function getHandSetScale(heading){
    var size = parseFloat(getComputedStyle(heading).fontSize) || 16;
    return Math.min(1, Math.max(0.45, size / 28));
  }

  function getHandSetValues(text, index, scale){
    var seed = hashHeading(text);
    var rotation = (((seed + index * 13) % 17) - 8) * scale;
    var lift = (((seed + index * 17) % 7) - 3) * scale;

    return {
      rotate: rotation,
      offsetY: lift,
      space: (0.08 * scale).toFixed(3) + 'em'
    };
  }

  function applyHandSetHeadings(){
    document.querySelectorAll('[data-hand-set]').forEach(function(heading){
      if (heading.dataset.handSetDone === 'true') return;

      var text = heading.textContent.trim();
      if (!text) return;

      var scale = getHandSetScale(heading);
      heading.textContent = '';
      heading.dataset.handSetDone = 'true';

      Array.from(text).forEach(function(char, index){
        var span = document.createElement('span');
        var letter = char === ' ' ? '\u00A0' : char;
        var values = getHandSetValues(text, index, scale);

        span.className = 'hand-set-letter';
        span.textContent = letter;
        span.style.setProperty('--rot', values.rotate + 'deg');
        span.style.setProperty('--dy', values.offsetY + 'px');
        span.style.zIndex = String(10 + index);
        span.style.marginRight = values.space;

        if (letter === '\u00A0') {
          span.style.width = '0.22em';
          span.style.marginRight = values.space;
        }

        heading.appendChild(span);
      });
    });
  }

  applyHandSetHeadings();

  function normalizePath(path){
    if (!path || path === '/') return '/';
    return path.replace(/\/index\.html$/, '/').replace(/\/$/, '') + '/';
  }

  function applyCurrentNavState(){
    var currentPath = normalizePath(window.location.pathname);
    document.querySelectorAll('.nav-links').forEach(function(nav){
      nav.querySelectorAll('a[aria-current="page"]').forEach(function(link){
        link.removeAttribute('aria-current');
      });

      nav.querySelectorAll('a[href]').forEach(function(link){
        var href = link.getAttribute('href');
        if (!href || href.indexOf('#') === 0 || href.indexOf('mailto:') === 0 || href.indexOf('http') === 0) return;
        if (normalizePath(href) === currentPath) {
          link.setAttribute('aria-current', 'page');
        }
      });
    });
  }

  applyCurrentNavState();

  document.querySelectorAll('.hero-video').forEach(function(video){
    function setHeroPlaybackRate(){
      video.defaultPlaybackRate = 0.75;
      video.playbackRate = 0.75;
    }

    setHeroPlaybackRate();
    video.addEventListener('loadedmetadata', setHeroPlaybackRate);
    video.addEventListener('play', setHeroPlaybackRate);
  });

  document.querySelectorAll('.nav-toggle').forEach(function(btn){
    var header = btn.closest('.shop-nav');
    var nav = header ? header.querySelector('.nav-links') : null;

    function setOpen(open){
      btn.setAttribute('aria-expanded', String(open));
      if (nav) nav.classList.toggle('show', open);
    }

    btn.addEventListener('click', function(){
      var expanded = btn.getAttribute('aria-expanded') === 'true';
      setOpen(!expanded);
    });

    if (nav) {
      nav.querySelectorAll('a').forEach(function(link){
        link.addEventListener('click', function(){
          setOpen(false);
        });
      });
    }

    document.addEventListener('keydown', function(event){
      if (event.key === 'Escape') {
        setOpen(false);
      }
    });
  });
});

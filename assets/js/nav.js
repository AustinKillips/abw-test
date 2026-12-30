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
      var readable = document.createElement('span');
      readable.className = 'sr-only';
      readable.textContent = text;
      heading.appendChild(readable);
      heading.dataset.handSetDone = 'true';

      Array.from(text).forEach(function(char, index){
        var span = document.createElement('span');
        var letter = char === ' ' ? '\u00A0' : char;
        var values = getHandSetValues(text, index, scale);

        span.className = 'hand-set-letter';
        span.setAttribute('aria-hidden','true');
        span.textContent = letter;
        span.style.setProperty('--rot', values.rotate + 'deg');
        span.style.setProperty('--dy', values.offsetY + 'px');
        span.style.zIndex = String(10 + index);
        span.style.marginRight = 'var(--letter-gap, ' + values.space + ')';

        if (letter === '\u00A0') {
          span.style.width = '0.22em';
          span.style.marginRight = 'var(--letter-gap, ' + values.space + ')';
        }

        heading.appendChild(span);
      });
    });
  }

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
        if (normalizePath(link.pathname) === currentPath) {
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

    var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'motion-toggle';
    video.after(toggle);
    function syncPlayback(){
      toggle.classList.toggle('is-paused', video.paused);
      toggle.textContent = video.paused ? 'Play video' : 'Pause video';
    }
    function play(){ video.play().catch(syncPlayback); }
    var wantsPlayback = !motion.matches && !navigator.connection?.saveData;
    var visible = !('IntersectionObserver' in window);
    function updatePlayback(){
      if (visible && !document.hidden && !document.body.classList.contains('mobile-menu-open') && wantsPlayback) play();
      else video.pause();
    }
    toggle.addEventListener('click', function(){
      wantsPlayback = video.paused;
      updatePlayback();
    });
    if (!visible) {
      new IntersectionObserver(function(entries){
        visible = entries[entries.length - 1].isIntersecting;
        updatePlayback();
      }).observe(video);
    }
    document.addEventListener('visibilitychange', updatePlayback);
    document.addEventListener('menuvisibilitychange', updatePlayback);
    var mobileHero = video.closest('.home-template .template-left .hero-photo');
    if (mobileHero) {
      mobileHero.addEventListener('click', function(event){
        if (!toggle.contains(event.target) && window.matchMedia('(max-width:620px)').matches) {
          toggle.click();
        }
      });
    }
    video.addEventListener('play', syncPlayback);
    video.addEventListener('pause', syncPlayback);
    motion.addEventListener('change', function(){ if (motion.matches) { wantsPlayback = false; video.pause(); } });
    syncPlayback();
    updatePlayback();
    setHeroPlaybackRate();
    video.addEventListener('loadedmetadata', setHeroPlaybackRate);
    video.addEventListener('play', setHeroPlaybackRate);
  });

  document.querySelectorAll('.nav-toggle').forEach(function(btn){
    var header = btn.closest('.shop-nav');
    var nav = header ? header.querySelector('.nav-links') : null;
    var mobile = window.matchMedia('(max-width:699px)');

    if (nav) {
      var logo = document.createElement('a');
      logo.className = 'mobile-menu-logo';
      logo.href = header.querySelector('.brand-mark').href;
      logo.setAttribute('aria-label', 'All Bikes Welcome home');
      logo.innerHTML = '<img src="' + new URL('assets/logos/alt-logo.svg', logo.href).href + '" alt="">';
      nav.prepend(logo);

      var footer = document.createElement('div');
      footer.className = 'mobile-menu-footer';
      footer.innerHTML = '<div class="mobile-menu-contact"><button type="button" class="pending-social" aria-live="polite"><span>call us</span><span hidden>coming <span data-hand-set>soon</span></span></button><a href="mailto:info@allbikeswelcome.org">email us</a><div class="mobile-menu-socials"></div></div><div class="mobile-menu-badges" role="group" aria-label="Community web badges"></div>';
      var socials = footer.querySelector('.mobile-menu-socials');
      var instagram = header.querySelector('.instagram-link');
      if (instagram) socials.appendChild(instagram.cloneNode(true));
      var shop = document.createElement('a');
      shop.href = new URL('store/', logo.href).href;
      shop.setAttribute('aria-label', 'Online shop');
      shop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h18l-2 12H5L3 8zm4 0 5-6 5 6M9 11v6m6-6v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
      socials.appendChild(shop);
      var donate = document.createElement('a');
      donate.href = 'https://givebutter.com/all-bikes-welcome';
      donate.setAttribute('aria-label', 'Donate');
      donate.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 14h4l3 3h6l4-4 2 2-6 6H8l-5-3zm9-3C3 5 9 0 12 5c3-5 9 0 0 6z" fill="currentColor"/></svg>';
      socials.appendChild(donate);
      ['e18.gif', 'a42.png', 'a127.gif', 'b14.png'].forEach(function(file){
        var source = document.querySelector('.home-footer-blinkies img[src$="' + file + '"]');
        if (source) footer.querySelector('.mobile-menu-badges').appendChild(source.cloneNode(true));
      });
      nav.appendChild(footer);
    }

    function setOpen(open){
      var wasOpen = btn.getAttribute('aria-expanded') === 'true';
      open = open && mobile.matches;
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.body.classList.toggle('mobile-menu-open', open);
      if (wasOpen !== open) document.dispatchEvent(new Event('menuvisibilitychange'));
      if (nav) nav.classList.toggle('show', open);
      document.querySelectorAll('body > main, body > footer, .hero-photo, .shop-nav .brand-mark, .shop-nav .utility-actions > a, .skip-link').forEach(function(item){
        item.inert = open;
      });
      if (open && nav) nav.querySelector('a').focus();
      if (!open && wasOpen && mobile.matches) btn.focus();
    }

    mobile.addEventListener('change', function(){setOpen(false);});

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
        var wasOpen = btn.getAttribute('aria-expanded') === 'true';
        setOpen(false);
        if (wasOpen) btn.focus();
      }
      if (event.key === 'Tab' && nav && btn.getAttribute('aria-expanded') === 'true') {
        var links = Array.from(nav.querySelectorAll('a[href], button')).filter(function(link){return link.getClientRects().length;});
        var focusable = links.concat(btn);
        var index = focusable.indexOf(document.activeElement);
        event.preventDefault();
        focusable[(index + (event.shiftKey ? -1 : 1) + focusable.length) % focusable.length].focus();
      }
    });
  });

  // Include the contact button inserted by the mobile menu.
  applyHandSetHeadings();

  document.querySelectorAll('.pending-social').forEach(function(button){
    const [label, notice] = button.children;
    let reset;
    function showNotice(){
      clearTimeout(reset);
      label.hidden = true;
      notice.hidden = false;
    }
    function restoreLabel(){
      notice.hidden = true;
      label.hidden = false;
    }
    button.addEventListener('pointerenter', function(event){
      if (event.pointerType === 'mouse') showNotice();
    });
    button.addEventListener('pointerleave', function(event){
      if (event.pointerType === 'mouse') restoreLabel();
    });
    button.addEventListener('click', function(){
      showNotice();
      reset = setTimeout(restoreLabel, 3000);
    });
  });
});

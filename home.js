(() => {
  'use strict';
  const photo = document.querySelector('.snapshot');
  const shelf = document.getElementById('shelf');
  const games = [...shelf.querySelectorAll('a')];
  const arrows = document.querySelectorAll('.stepper button');
  const menu = [...document.querySelectorAll('.mast nav a')];
  const gamesSection = document.getElementById('games');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  function flip(showFacts) {
    photo.setAttribute('aria-pressed', String(showFacts));
    photo.setAttribute('aria-label', showFacts ? 'Show my photo again' : 'Flip my photo for fun facts');
    photo.querySelector('.front').setAttribute('aria-hidden', String(showFacts));
    photo.querySelector('.back').setAttribute('aria-hidden', String(!showFacts));
    photo.setAttribute('aria-describedby', showFacts ? 'facts' : 'portrait-caption');
  }
  photo.addEventListener('click', () => flip(photo.getAttribute('aria-pressed') === 'false'));
  photo.addEventListener('keydown', event => {
    if (event.key === 'Escape') flip(false);
  });

  const random = document.querySelector('.lucky');
  random.addEventListener('click', () => {
    const pick = games[Math.floor(Math.random() * games.length)];
    location.assign(pick.href);
  });
  // The original cards stay in their authored order and are the only keyboard/
  // assistive-technology destinations. Presentation copies make the loop seamless.
  const originals = [...shelf.children];
  const motion = document.getElementById('shelf-motion');
  const PIXELS_PER_SECOND = 14;
  const MANUAL_REST_MS = 7000;
  let copies = [], cycle = 0, position = 0, lastFrame = 0, frameId = 0;
  let playing = !reduce.matches, visible = false, hovering = false, focused = false;
  let dragging = false, manualUntil = 0, normalizing = false;

  function buildCopies() {
    const count = Math.min(originals.length, 4);
    copies = originals.slice(0, count).map(card => {
      const copy = card.cloneNode(true);
      copy.dataset.scrollCopy = 'true';
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelectorAll('a').forEach(a => a.tabIndex = -1);
      copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      shelf.append(copy);
      return copy;
    });
    shelf.dataset.motionReady = 'true';
  }

  function measure() {
    if (!copies.length) return;
    cycle = copies[0].getBoundingClientRect().left - originals[0].getBoundingClientRect().left;
    if (cycle > 0 && shelf.scrollLeft >= cycle) shelf.scrollLeft %= cycle;
    position = shelf.scrollLeft;
    lastFrame = 0;
    updateShelf();
    schedule();
  }

  function updateShelf() {
    const left = shelf.scrollLeft;
    arrows[0].disabled = left < 2 || cycle > 0 && left >= cycle - 2;
    arrows[1].disabled = shelf.scrollWidth - shelf.clientWidth < 2;
  }

  function setMotionButton() {
    motion.querySelector('.motion-icon').textContent = playing ? 'Ⅱ' : '▸';
    motion.querySelector('.motion-label').textContent = playing ? 'Pause' : 'Play';
    motion.setAttribute('aria-label', playing ? 'Pause automatic game scrolling' : 'Play automatic game scrolling');
  }

  function canDrift(now) {
    return playing && visible && !document.hidden && !hovering && !focused &&
      !dragging && now >= manualUntil && cycle > shelf.clientWidth;
  }

  function tick(now) {
    frameId = 0;
    if (canDrift(now)) {
      if (!lastFrame) position = shelf.scrollLeft % cycle;
      else position = (position + PIXELS_PER_SECOND * Math.min(0.1, (now - lastFrame) / 1000)) % cycle;
      lastFrame = now;
      shelf.scrollLeft = position;
    } else {
      lastFrame = 0;
      position = shelf.scrollLeft;
    }
    if (playing && visible && !document.hidden) schedule();
  }

  function schedule() {
    if (!frameId && playing && visible && !document.hidden) {
      frameId = requestAnimationFrame(tick);
    }
  }

  function resetMotion() {
    lastFrame = 0;
    position = shelf.scrollLeft;
    if (frameId && (!playing || !visible || document.hidden)) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
    schedule();
  }

  function rest() {
    manualUntil = performance.now() + MANUAL_REST_MS;
    resetMotion();
  }

  // Native scrolling and the arrow buttons keep working. Once the presentation
  // copy of the first card is in view, normalize to the identical original.
  function page(direction) {
    rest();
    if (games.length < 2) return;
    const step = games[1].getBoundingClientRect().left - games[0].getBoundingClientRect().left;
    if (!(step > 0)) return;
    const count = Math.max(1, Math.round(shelf.clientWidth / step));
    if (cycle > 0 && shelf.scrollLeft >= cycle - 2) shelf.scrollLeft = shelf.scrollLeft % cycle;
    const offset = Math.round(shelf.scrollLeft / step);
    const pageIndex = direction > 0 ? Math.floor(offset / count) + 1 : Math.ceil(offset / count) - 1;
    const left = Math.max(0, Math.min(cycle || shelf.scrollWidth - shelf.clientWidth, pageIndex * count * step));
    shelf.scrollTo({left, behavior: reduce.matches ? 'instant' : 'smooth'});
  }

  if (motion && originals.length > 1) {
    buildCopies();
    motion.hidden = false;
    setMotionButton();
    motion.addEventListener('click', () => {
      playing = !playing;
      if (playing) manualUntil = 0;
      setMotionButton();
      resetMotion();
    });
    arrows.forEach(button => button.addEventListener('click', () => page(Number(button.dataset.dir))));
    shelf.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') { hovering = true; resetMotion(); }
    });
    shelf.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'touch') { hovering = false; resetMotion(); }
    });
    shelf.addEventListener('focusin', () => { focused = true; resetMotion(); });
    shelf.addEventListener('focusout', event => {
      if (!shelf.contains(event.relatedTarget)) { focused = false; resetMotion(); }
    });
    shelf.addEventListener('pointerdown', () => { dragging = true; rest(); }, {passive:true});
    const finishDrag = () => { if (dragging) { dragging = false; rest(); } };
    addEventListener('pointerup', finishDrag, {passive:true});
    addEventListener('pointercancel', finishDrag, {passive:true});
    shelf.addEventListener('wheel', rest, {passive:true});
    shelf.addEventListener('scroll', () => {
      if (!normalizing && cycle > 0 && shelf.scrollLeft >= cycle) {
        normalizing = true;
        shelf.scrollLeft %= cycle;
        normalizing = false;
      }
      updateShelf();
      if (!canDrift(performance.now())) position = shelf.scrollLeft;
    }, {passive:true});
    reduce.addEventListener('change', event => {
      if (event.matches) { playing = false; setMotionButton(); resetMotion(); }
    });
    document.addEventListener('visibilitychange', resetMotion);
    new ResizeObserver(measure).observe(shelf);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
        resetMotion();
      }, {threshold:0.08}).observe(shelf);
    } else {
      const checkVisible = () => {
        const rect = shelf.getBoundingClientRect();
        visible = rect.bottom > 0 && rect.top < innerHeight;
        resetMotion();
      };
      addEventListener('scroll', checkVisible, {passive:true});
      addEventListener('resize', checkVisible);
      checkVisible();
    }
    measure();
  } else {
    arrows.forEach(button => button.addEventListener('click', () => page(Number(button.dataset.dir))));
    shelf.addEventListener('scroll', updateShelf, {passive:true});
  }

  function currentSection() {
    const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let current = '#about';
    // On tall screens Games and Projects can share the same scroll position.
    if (bottom && (location.hash === '#games' || location.hash === '#projects')) {
      current = location.hash;
    } else if (bottom && scrollY > 2) {
      current = '#projects';
    } else if (scrollY > 2 && gamesSection.getBoundingClientRect().top <= innerHeight * .38) {
      current = '#games';
    }
    menu.forEach(link => {
      if (link.hash === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', currentSection, {passive:true});
  addEventListener('hashchange', currentSection);
  addEventListener('resize', currentSection);
  currentSection();
  updateShelf();
})();

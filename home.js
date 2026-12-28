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
  const PIXELS_PER_SECOND = 16.1;
  const MANUAL_REST_MS = 7000;
  let before = [], after = [], origin = 0, cycle = 0, position = 0, lastFrame = 0, frameId = 0;
  let playing = !reduce.matches, visible = false, hovering = false, focused = false;
  let dragging = false, manualUntil = 0, normalizing = false;

  function buildCopies() {
    function clone(card, side) {
      const copy = card.cloneNode(true);
      copy.dataset.scrollCopy = side;
      copy.setAttribute('aria-hidden', 'true');
      copy.removeAttribute('id');
      copy.querySelectorAll('a').forEach(a => a.tabIndex = -1);
      copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      return copy;
    }
    // Complete buffers on both sides allow a full viewport to scroll past
    // either seam, even while autoplay is paused or on wide displays.
    before = originals.map(card => clone(card, 'before'));
    after = originals.map(card => clone(card, 'after'));
    shelf.prepend(...before);
    shelf.append(...after);
    shelf.dataset.motionReady = 'true';
  }

  function wrap(left) {
    const offset = ((left - origin) % cycle + cycle) % cycle;
    // Scroll offsets may round to whole CSS pixels. Treat the subpixel
    // equivalent of the start as the start, not the very end of a lap.
    return origin + (cycle - offset < 1 ? 0 : offset);
  }

  function measure() {
    if (!after.length) return;
    const oldCycle = cycle;
    const progress = oldCycle > 0 ? (wrap(shelf.scrollLeft) - origin) / oldCycle : 0;
    const nextOrigin = originals[0].getBoundingClientRect().left - before[0].getBoundingClientRect().left;
    const nextCycle = after[0].getBoundingClientRect().left - originals[0].getBoundingClientRect().left;
    if (oldCycle > 0 && Math.abs(nextOrigin - origin) < .5 && Math.abs(nextCycle - cycle) < .5) {
      updateShelf();
      schedule();
      return;
    }
    origin = nextOrigin;
    cycle = nextCycle;
    if (cycle > 0) shelf.scrollLeft = origin + progress * cycle;
    position = shelf.scrollLeft;
    lastFrame = 0;
    updateShelf();
    schedule();
  }

  function updateShelf() {
    const canLoop = cycle > shelf.clientWidth;
    const overflow = shelf.scrollWidth - shelf.clientWidth > 2;
    arrows[0].disabled = canLoop ? false : !overflow || shelf.scrollLeft < 2;
    arrows[1].disabled = canLoop ? false : !overflow || shelf.scrollLeft >= shelf.scrollWidth - shelf.clientWidth - 2;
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
      if (!lastFrame) position = wrap(shelf.scrollLeft);
      else position = wrap(position + PIXELS_PER_SECOND * Math.min(0.1, (now - lastFrame) / 1000));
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

  // Rebase to the identical card in the middle set before stepping.
  // The smooth scroll can cross either seam without hitting a physical end.
  function page(direction) {
    rest();
    if (games.length < 2) return;
    const step = games[1].getBoundingClientRect().left - games[0].getBoundingClientRect().left;
    if (!(step > 0)) return;
    const count = Math.max(1, Math.round(shelf.clientWidth / step));
    const canLoop = cycle > shelf.clientWidth;
    const current = canLoop ? wrap(shelf.scrollLeft) : shelf.scrollLeft;
    if (canLoop && Math.abs(current - shelf.scrollLeft) > 1) shelf.scrollLeft = current;
    const offset = Math.round((current - (canLoop ? origin : 0)) / step);
    const target = (canLoop ? origin : 0) + (offset + direction * count) * step;
    const left = canLoop ? target : Math.max(0, Math.min(shelf.scrollWidth - shelf.clientWidth, target));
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
      if (!normalizing && cycle > shelf.clientWidth &&
          (shelf.scrollLeft < 2 || shelf.scrollLeft >= shelf.scrollWidth - shelf.clientWidth - 2)) {
        normalizing = true;
        shelf.scrollLeft = wrap(shelf.scrollLeft);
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

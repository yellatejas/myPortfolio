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
  function updateShelf() {
    arrows[0].disabled = shelf.scrollLeft < 2;
    arrows[1].disabled = shelf.scrollWidth - shelf.clientWidth - shelf.scrollLeft < 2;
  }
  function page(direction) {
    const step = games[1].getBoundingClientRect().left - games[0].getBoundingClientRect().left;
    const count = Math.max(1, Math.round(shelf.clientWidth / step));
    const offset = Math.round(shelf.scrollLeft / step);
    const pageIndex = direction > 0 ? Math.floor(offset / count) + 1 : Math.ceil(offset / count) - 1;
    const left = pageIndex * count * step;
    shelf.scrollTo({left, behavior: reduce.matches ? 'instant' : 'smooth'});
  }
  arrows.forEach(button => button.addEventListener('click', () => page(Number(button.dataset.dir))));
  shelf.addEventListener('scroll', updateShelf, {passive:true});
  new ResizeObserver(updateShelf).observe(shelf);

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

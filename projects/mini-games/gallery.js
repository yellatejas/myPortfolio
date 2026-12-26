(() => {
  'use strict';

  const categories = [...document.querySelectorAll('[data-filter]')];
  const search = document.querySelector('#search');
  const clear = document.querySelector('.clear');
  const random = document.querySelector('.lucky');
  const count = document.querySelector('.count');
  const empty = document.querySelector('.empty');
  const normalize = text => text.toLowerCase().replace(/[\s-]+/g, ' ').trim();
  const games = [...document.querySelectorAll('.project-card')].map(card => ({
    card,
    category: card.dataset.category,
    text: normalize([card.querySelector('h2').textContent, card.querySelector('p').textContent,
      card.dataset.category, card.dataset.keywords].join(' '))
  }));
  let category = 'all';
  let matches = games;

  function update() {
    const words = normalize(search.value).split(' ');
    matches = games.filter(game => {
      const visible = (category === 'all' || game.category === category) &&
        words.every(word => game.text.includes(word));
      game.card.hidden = !visible;
      return visible;
    });
    for (const button of categories) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === category));
    }
    count.textContent = matches.length === 1 ? '1 game' : matches.length + ' games';
    random.disabled = matches.length === 0;
    empty.hidden = matches.length > 0;
    clear.hidden = search.value.length === 0;
  }

  function resetSearch() {
    search.value = '';
    update();
    search.focus();
  }

  for (const button of categories) {
    button.addEventListener('click', () => {
      category = button.dataset.filter;
      update();
    });
  }
  search.addEventListener('input', update);
  clear.addEventListener('click', resetSearch);
  empty.querySelector('button').addEventListener('click', () => {
    category = 'all';
    resetSearch();
  });
  random.addEventListener('click', () => {
    const choice = matches[Math.floor(Math.random() * matches.length)];
    if (choice) location.assign(choice.card.href);
  });

  document.querySelector('.search').hidden = false;
  document.querySelector('.browse').hidden = false;
  random.hidden = false;
  window.addEventListener('pageshow', update);
  update();
})();

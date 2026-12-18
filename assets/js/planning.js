// Les horaires restent disponibles si ce script ne se charge pas.
(() => {
  const F = [
    ['all','Tout', () => true],
    ['debut','Débutants', s => ['tous','fond','femmes'].includes(s.public)],
    ['jeunes','Enfants & ados', s => ['kids','ados','juv','adojuv'].includes(s.public)],
    ['femmes','Femmes', s => s.public === 'femmes'],
    ['gi','Gi', s => s.t !== 'nogi'],
    ['nogi','No-Gi', s => s.t !== 'gi'],
    ['avance','Avancés & compét', s => s.public === 'avance' || s.public === 'compet'],
    ['libre','Libre encadré', s => s.public === 'libre'],
  ];
  const week = document.getElementById('week'), chips = document.getElementById('plChips'), count = document.getElementById('plCount');
  if (!week || !chips) return;
  const days = [...week.querySelectorAll('.day')];
  const cards = week.querySelectorAll('.ss');
  const mobile = matchMedia('(width < 600px)');
  const today = days[(new Date().getDay() + 6) % 7];
  today.classList.add('today');
  today.querySelector('small').textContent = 'Aujourd’hui';

  let active = 'all';
  function layout() {
    // Conserver le même ordre de lecture au clavier et à l’écran.
    if (mobile.matches) week.prepend(today);
    else week.append(...days);
    for (const day of days) {
      day.open = !mobile.matches || day === today || active !== 'all';
    }
  }
  mobile.addEventListener('change', layout);

  function apply(key) {
    const [id, , test] = F.find(f => f[0] === key) || F[0];
    active = id;
    let n = 0;
    for (const card of cards) {
      card.hidden = !test(card.dataset);
      if (!card.hidden) n++;
    }
    for (const day of days) day.hidden = !day.querySelector('.ss:not([hidden])');
    for (const chip of chips.children) chip.setAttribute('aria-pressed', String(chip.dataset.k === id));
    count.textContent = n + (n > 1 ? ' créneaux' : ' créneau');
    layout();
  }
  for (const [k, label] of F) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.k = k;
    b.textContent = label;
    b.addEventListener('click', () => apply(k));
    chips.append(b);
  }
  apply(new URLSearchParams(location.search).get('f'));
  chips.parentElement.hidden = false;
  document.addEventListener('click', e => {
    const link = e.target.closest('[data-filtre]');
    if (link && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) apply(link.dataset.filtre);
  });
})();

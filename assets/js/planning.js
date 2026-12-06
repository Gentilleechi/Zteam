// Planning 2026-2027 (lot Claude). Données reprises à l'identique de l'ancien accueil (source : planning publié par la Z-TEAM).
(() => {
  // [jour 0=lundi, début, fin, tenue, public]
  const S = [
    [0,'12:00','14:00','gi','tous'],[0,'12:00','14:00','mix','libre'],[0,'18:30','20:00','nogi','tous'],
    [1,'12:00','14:00','nogi','tous'],[1,'19:30','20:30','gi','fond'],[1,'20:30','22:00','gi','avance'],
    [2,'12:00','14:00','mix','libre'],[2,'12:00','13:00','gi','kids'],[2,'13:00','14:00','gi','adojuv'],[2,'21:00','22:30','nogi','tous'],
    [3,'12:00','14:00','nogi','tous'],[3,'19:30','20:30','gi','fond'],[3,'20:30','22:00','gi','avance'],
    [4,'12:00','14:00','gi','tous'],
    [5,'12:00','13:00','gi','kids'],[5,'13:00','14:00','gi','adojuv'],[5,'18:00','20:00','gi','fond'],
    [6,'11:00','13:00','gi','compet'],[6,'13:00','14:00','nogi','ados'],[6,'13:00','14:00','nogi','juv'],[6,'14:00','15:00','gi','kids'],
    [6,'17:00','18:30','gi','femmes'],[6,'17:30','18:30','nogi','tous'],[6,'18:30','20:00','mix','libre'],
  ];
  const DAYS = ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
  const PUB = {
    tous:['Tous niveaux','Débutants bienvenus'], fond:['Fondamentaux','Les bases, pas à pas'], avance:['Avancés','Pratiquants confirmés'],
    compet:['Compétition','Préparation aux tournois'], kids:['Kids','6 – 9 ans'], ados:['Ados','10 – 13 ans'], juv:['Juvéniles','14 – 17 ans'],
    adojuv:['Ados & juvéniles','10 – 13 ans · 14 – 17 ans'], femmes:['100 % femmes','Toutes ceintures'], libre:['Libre encadré','Gi ou No-Gi'],
  };
  const TN = { gi:'Gi', nogi:'No-Gi', mix:'Gi · No-Gi' };
  const F = [
    ['all','Tout', () => true],
    ['debut','Débutants', s => s[4] === 'tous' || s[4] === 'fond'],
    ['jeunes','Enfants & ados', s => ['kids','ados','juv','adojuv'].includes(s[4])],
    ['femmes','Femmes', s => s[4] === 'femmes'],
    ['gi','Gi', s => s[3] !== 'nogi'],
    ['nogi','No-Gi', s => s[3] !== 'gi'],
    ['avance','Avancés & compét', s => s[4] === 'avance' || s[4] === 'compet'],
    ['libre','Libre encadré', s => s[4] === 'libre'],
  ];
  const week = document.getElementById('week'), chips = document.getElementById('plChips'), count = document.getElementById('plCount');
  if (!week || !chips) return;
  const today = (new Date().getDay() + 6) % 7;
  const h = v => +v.slice(0,2) + +v.slice(3)/60;
  const hours = S.reduce((a, s) => a + h(s[2]) - h(s[1]), 0);
  const facts = document.getElementById('plFacts');
  if (facts) facts.innerHTML = `<div><b>7/7</b><span>jours d’entraînement</span></div><div><b>${S.length}</b><span>créneaux par semaine</span></div><div><b>${Math.round(hours)} h</b><span>de tatami</span></div>`;

  const cards = [];
  DAYS.forEach((name, d) => {
    const day = document.createElement('div'); day.className = 'day' + (d === today ? ' today' : '');
    day.setAttribute('role', 'group'); day.setAttribute('aria-label', name);
    day.innerHTML = `<h3>${name}<small>${d === today ? 'Aujourd’hui' : ''}</small></h3>`;
    const list = document.createElement('div'); list.className = 'slots';
    S.filter(s => s[0] === d).sort((a, b) => h(a[1]) - h(b[1])).forEach(s => {
      const [t, sub] = PUB[s[4]];
      const el = document.createElement('article'); el.className = 'ss'; el.dataset.t = s[3];
      el.innerHTML = `<div class="top"><time>${s[1]} – ${s[2]}</time><span class="tn">${TN[s[3]]}</span></div><b>${t}</b><span class="age">${sub}</span>`;
      list.append(el); cards.push([el, s]);
    });
    day.append(list); week.append(day);
  });

  function apply(key) {
    const test = (F.find(f => f[0] === key) || F[0])[2]; let n = 0;
    cards.forEach(([el, s]) => { const on = test(s); el.hidden = !on; n += on; });
    week.querySelectorAll('.day').forEach(d => d.classList.toggle('empty', !d.querySelector('.ss:not([hidden])')));
    [...chips.children].forEach(c => c.setAttribute('aria-pressed', String(c.dataset.k === key)));
    if (count) count.textContent = n + (n > 1 ? ' créneaux' : ' créneau');
  }
  F.forEach(([k, label]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.k = k; b.textContent = label;
    b.addEventListener('click', () => apply(k)); chips.append(b);
  });
  // liens « planning filtré » (#planning?f=jeunes depuis les autres pages, ou data-filtre)
  const f0 = new URLSearchParams(location.search).get('f');
  apply(F.some(f => f[0] === f0) ? f0 : 'all');
  document.addEventListener('click', e => { const a = e.target.closest('[data-filtre]'); if (a) apply(a.dataset.filtre); });
})();

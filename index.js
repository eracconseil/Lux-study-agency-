/* Lux Study Agency v2, accueil : ouverture, vol lié au défilement, scènes plein écran, en-tête, tarifs, formulaire.
   Seuls transform et opacity bougent (plus le tracé du trajet). Tout est calculé dans une seule boucle rAF, et seulement quand on défile. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* Ouverture : la photo se pose, le titre monte */
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('ready'); }); });

  /* Rentrée : mois restants avant septembre */
  var now = new Date(), y = now.getFullYear(), m = now.getMonth();
  var ry = m >= 8 ? y + 1 : y, left = (ry * 12 + 8) - (y * 12 + m);
  $$('.r-year').forEach(function (e) { e.textContent = ry; });
  $$('.r-left').forEach(function (e) { e.textContent = left <= 1 ? 'moins d’un mois' : left + ' mois'; });
  $$('.r-note').forEach(function (e) {
    if (left > 12) e.textContent = 'Vous êtes en avance : la période conseillée pour commencer s’ouvre 12 mois avant la rentrée.';
    else if (left < 6) e.textContent = 'La période conseillée (6 à 12 mois avant la rentrée) est passée : contactez-nous vite pour voir ce qui reste possible.';
  });

  /* Le vol */
  var trip = $('#parcours'), route = $('#route'), plane = $('#plane'), km = $('#km');
  var steps = $$('.st'), rail = $$('.rail i'), wps = $$('.map .wp');
  var mapSvg = route && route.ownerSVGElement;
  var fitMap = function () { if (mapSvg) mapSvg.setAttribute('viewBox', matchMedia('(max-width: 900px)').matches ? '120 100 380 760' : '40 60 520 790'); };
  fitMap(); addEventListener('resize', fitMap);
  var L = route ? route.getTotalLength() : 0;
  var KM = 5012; // distance orthodromique Abidjan – Luxembourg
  var BOUNDS = [0, .14, .40, .66, .90]; // début de chaque étape, en part du défilement de la section
  if (route) {
    route.style.strokeDasharray = L + ' ' + L;
    wps.forEach(function (g) { var p = route.getPointAtLength(L * parseFloat(g.getAttribute('data-t'))); g.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')'); });
  }
  var cur = -1;
  function setStep(i) {
    if (i === cur) return; cur = i;
    steps.forEach(function (s, k) { s.classList.toggle('on', k === i); s.setAttribute('aria-hidden', String(k !== i)); });
  }
  function fly(p) {
    // p : progression de la section (0 → 1). t : position de l'avion sur le trajet.
    var t = clamp((p - BOUNDS[1]) / (BOUNDS[4] - BOUNDS[1]), 0, 1);
    var i = 0; for (var k = 0; k < BOUNDS.length; k++) if (p >= BOUNDS[k]) i = k;
    setStep(i);
    rail.forEach(function (r, k) { r.style.setProperty('--f', clamp(t * 3 - k, 0, 1).toFixed(3)); });
    if (!route) return;
    route.style.strokeDashoffset = (L * (1 - t)).toFixed(1);
    var a = route.getPointAtLength(L * t), b = route.getPointAtLength(Math.min(L, L * t + 1)), c = route.getPointAtLength(Math.max(0, L * t - 1));
    var ang = Math.atan2(b.y - c.y, b.x - c.x) * 180 / Math.PI + 90;
    var s = 1 + Math.sin(t * Math.PI) * .35; // l'avion « monte » puis redescend
    plane.setAttribute('transform', 'translate(' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ') scale(' + s.toFixed(3) + ')');
    wps.forEach(function (g) { g.classList.toggle('on', t >= parseFloat(g.getAttribute('data-t')) - .001); });
    km.textContent = Math.round(KM * t).toLocaleString('fr-FR') + ' km';
  }

  /* Scènes empilées : la photo se resserre en entrant, s'assombrit quand la suivante la recouvre */
  var scenes = $$('[data-scene]').map(function (s) { return { el: s, ph: $('.ph', s), shade: $('.shade', s) }; });
  var hero = $('#hero'), heroBg = $('#hero-bg'), top = $('#top');
  var pars = $$('[data-par]');
  var darks = $$('[data-dark]');

  function frame() {
    ticking = false;
    var vh = innerHeight, sy = scrollY;
    if (trip) {
      var r = trip.getBoundingClientRect();
      fly(clamp(-r.top / (r.height - vh), 0, 1));
    }
    if (!reduce) {
      if (heroBg) { var hp = clamp(sy / vh, 0, 1); heroBg.style.transform = 'translate3d(0,' + (hp * 18).toFixed(2) + '%,0)'; }
      scenes.forEach(function (s, k) {
        var r = s.el.getBoundingClientRect();
        var enter = clamp(1 - r.top / vh, 0, 1);            // 0 quand la scène arrive en bas, 1 quand elle est en place
        s.ph.style.transform = 'scale(' + (1.16 - .16 * enter).toFixed(4) + ')';
        var next = scenes[k + 1];
        var cover = next ? clamp(1 - next.el.getBoundingClientRect().top / vh, 0, 1) : 0;
        s.shade.style.opacity = (cover * .6).toFixed(3);
      });
      pars.forEach(function (el) {
        var r = el.parentNode.getBoundingClientRect();
        var p = (r.top + r.height / 2 - vh / 2) / vh;
        el.style.transform = 'translate3d(0,' + (p * -parseFloat(el.getAttribute('data-par')) * 100).toFixed(2) + 'px,0)';
      });
    }
    // En-tête : transparent sur l'ouverture, sombre sur les sections sombres, blanc ailleurs
    if (top) {
      var y = 36, mode = 'solid';
      if (hero && hero.getBoundingClientRect().bottom > y) mode = 'clear';
      else darks.forEach(function (d) { var r = d.getBoundingClientRect(); if (r.top <= y && r.bottom > y) mode = 'dark'; });
      top.classList.toggle('solid', mode === 'solid');
      top.classList.toggle('dark', mode === 'dark');
    }
  }
  var ticking = false;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  frame();

  /* Tableau des forfaits : construit depuis une seule liste */
  var CHECK = '<svg class="ic" viewBox="0 0 24 24" role="img" aria-label="Inclus"><path d="M20 6 9 17l-5-5"/></svg>';
  var NO = '<span class="no" role="img" aria-label="Non inclus"></span>';
  var GROUPS = [
    ['Orientation et conseils', 1, ['Analyse du profil scolaire de l’étudiant', 'Entretien avec les parents', 'Recherche d’universités et d’écoles adaptées', 'Sélection d’établissements', 'Conseils sur le budget des études', 'Orientation académique personnalisée']],
    ['Candidatures et visa', 2, ['Constitution du dossier d’admission', 'Vérification des pièces scolaires', 'Lettres de motivation et préparation du CV', 'Dépôt et suivi des candidatures', 'Assistance pour le dossier de séjour et le visa étudiant']],
    ['Départ et arrivée au Luxembourg', 3, ['Préparation au départ et budget prévisionnel', 'Accompagnement dans la recherche de logement', 'Assistance à l’organisation du transfert depuis l’aéroport', 'Accompagnement aux formalités communales', 'Assistance pour les démarches bancaires et d’assurance']],
    ['Les trois premiers mois', 3, ['Suivi administratif', 'Assistance à l’installation', 'Orientation vers les services utiles aux étudiants', 'Points de suivi avec l’étudiant et sa famille']]
  ];
  var body = $('#cmp-body');
  if (body) {
    var rows = '';
    GROUPS.forEach(function (g) {
      rows += '<tr class="grp"><th scope="rowgroup">' + g[0] + '</th><td data-col="1"></td><td data-col="2" class="rec"></td><td data-col="3"></td></tr>';
      g[2].forEach(function (item) {
        rows += '<tr><th scope="row">' + item + '</th>';
        for (var c = 1; c <= 3; c++) rows += '<td data-col="' + c + '"' + (c === 2 ? ' class="rec"' : '') + '>' + (c >= g[1] ? CHECK : NO) + '</td>';
        rows += '</tr>';
      });
    });
    body.innerHTML = rows;
  }
  var cmp = $('#cmp');
  $$('.pick button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.pick button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      cmp.setAttribute('data-show', b.getAttribute('data-pick'));
    });
  });

  /* Formulaire : prépare l'e-mail, comme sur le site actuel */
  var form = $('#form');
  $$('[data-pack]').forEach(function (a) {
    a.addEventListener('click', function () { if (form) form.elements.pack.value = a.getAttribute('data-pack'); });
  });
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements, name = f['name'].value.trim(), mail = f.email.value.trim();
    var okName = !!name, okMail = /.+@.+\..+/.test(mail);
    f['name'].setAttribute('aria-invalid', String(!okName));
    f.email.setAttribute('aria-invalid', String(!okMail));
    $('#form-err').hidden = okName && okMail;
    if (!okName) { f['name'].focus(); return; }
    if (!okMail) { f.email.focus(); return; }
    var msg = 'Bonjour,\n\nJe suis ' + name + '. ' + (f.message.value.trim() || 'Je souhaite un premier échange pour évaluer mon projet d’études au Luxembourg.') +
      '\n\nNiveau visé : ' + f.level.value + '\nForfait : ' + f.pack.value + '\nE-mail : ' + mail + (f.phone.value.trim() ? '\nTéléphone : ' + f.phone.value.trim() : '') + '\n';
    location.href = 'mailto:info@etudierauluxembourg.com?subject=' + encodeURIComponent('Demande de premier échange, projet d’études') + '&body=' + encodeURIComponent(msg);
  });
})();

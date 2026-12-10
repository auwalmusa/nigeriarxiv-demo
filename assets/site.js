/* NigeriaRxiv concept demonstration. Runs entirely in the browser: nothing is sent or stored. */
(function () {
  'use strict';
  var DATA = window.NRX || [];
  var CHAL = window.NRX_CHALLENGES || {};

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function params() { return new URLSearchParams(window.location.search); }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* Demonstration messages */
  var toast = $('#toast'), toastText = $('#toast-text'), toastTimer;
  function say(msg) {
    if (!toast) return;
    toastText.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, 9000);
  }
  if (toast) {
    $('.toast-close', toast).addEventListener('click', function () { toast.hidden = true; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toast.hidden = true; });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-demo]');
    if (a) { e.preventDefault(); say(a.getAttribute('data-demo') + ' This is a concept demonstration.'); }
  });

  /* Shared result markup */
  function resultItem(p) {
    return '<li class="result"><a class="result-title" href="preprint-' + p.id + '.html">' + esc(p.title) + '</a>' + (p.collab ? '<span class="badge">Open to collaboration</span>' : '') +
      '<span class="authors">' + esc(p.authors.join(', ')) + '</span>' +
      '<span class="meta">' + esc(p.institution) + ' · <a href="discipline-' + p.disciplineSlug + '.html">' + esc(p.discipline) +
      '</a>' + (p.also.length ? ' (also ' + p.also.map(function (a) { return esc(a); }).join(', ') + ')' : '') + ' · doi: ' + esc(p.doi) + ' · Posted [date]</span></li>';
  }

  /* Search forms navigate in script (works inside sandboxed previews too) */
  $$('form[action="search.html"]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var qs = new URLSearchParams();
      $$('input[name], select[name]', f).forEach(function (el) { if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return; if (el.value.trim()) qs.set(el.name, el.value.trim()); });
      var s = qs.toString();
      window.location.href = 'search.html' + (s ? '?' + s : '');
    });
  });

  /* Header search keeps the query */
  var hq = $('#hq');
  if (hq && params().get('q')) hq.value = params().get('q');

  /* Preprint record: tabs */
  var tabs = $$('.tabs [role="tab"]');
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); selectTab(tabs[(i + 1) % tabs.length], true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); selectTab(tabs[(i - 1 + tabs.length) % tabs.length], true); }
    });
  });

  /* Preprint record: citations */
  var main = $('[data-preprint]');
  if (main) {
    var id = Number(main.getAttribute('data-preprint'));
    var p = DATA.filter(function (x) { return x.id === id; })[0];
    var year = p.doi.split('.')[2];
    var url = 'https://doi.org/' + p.doi;
    var a = p.authors;
    var server = '<i>NigeriaRxiv</i>';
    var apaTitle = p.title.replace(/: (\w)/, function (m, c) { return ': ' + c.toUpperCase(); });
    var styles = {
      apa: esc(a.slice(0, -1).join(', ')) + ', &amp; ' + esc(a[a.length - 1]) + '. (' + year + '). ' + esc(apaTitle) + '. ' + server + '. ' + url,
      harvard: esc(a.slice(0, -1).join(', ')) + ' and ' + esc(a[a.length - 1]) + ' (' + year + ') ‘' + esc(p.title) + '’, ' + server + ' [Preprint]. Available at: ' + url + ' (Accessed: [date]).',
      ieee: esc(a.slice(0, -1).join(', ')) + ', and ' + esc(a[a.length - 1]) + ', “' + esc(p.title) + ',” ' + server + ', ' + year + ', doi: ' + esc(p.doi) + '.',
      vancouver: esc(a.join(', ')) + '. ' + esc(p.title) + ' [Preprint]. ' + server + '; ' + year + '. Available from: ' + url
    };
    var sel = $('#cstyle'), out = $('#citation');
    function show() { out.innerHTML = styles[sel.value]; }
    sel.addEventListener('change', show); show();
    var stem = 'nigeriarxiv-' + p.doi.split('/')[1].replace(/^nrx\./, '').replace(/\./g, '-');
    $$('[data-cite]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        if (link.getAttribute('data-cite') === 'ris') {
          var ris = ['TY  - JOUR', 'TI  - ' + p.title].concat(a.map(function (x) { return 'AU  - ' + x; }),
            ['PY  - ' + year, 'T2  - NigeriaRxiv', 'DO  - ' + p.doi, 'UR  - ' + url, 'AB  - ' + p.abstract],
            p.keywords.map(function (k) { return 'KW  - ' + k; }), ['N1  - Preprint. Not peer reviewed.', 'ER  - ', '']);
          download(stem + '.ris', ris.join('\r\n'), 'application/x-research-info-systems');
        } else {
          var bib = '@misc{' + stem.replace(/-/g, '_') + ',\n  author = {' + a.join(' and ') + '},\n  title = {{' + p.title +
            '}},\n  year = {' + year + '},\n  publisher = {NigeriaRxiv},\n  doi = {' + p.doi + '},\n  url = {' + url +
            '},\n  note = {Preprint. Not peer reviewed}\n}\n';
          download(stem + '.bib', bib, 'application/x-bibtex');
        }
      });
    });
  }

  /* Search */
  var results = $('#results');
  if (results) {
    var q = params();
    var form = $('#advanced');
    ['q', 'author', 'institution', 'discipline', 'type', 'funder', 'challenge'].forEach(function (k) {
      var el = form.elements[k];
      if (el && q.get(k)) el.value = q.get(k);
    });
    if (q.get('collab') && form.elements.collab) form.elements.collab.checked = true;
    function has(hay, needle) {
      var h = hay.toLowerCase(), words = h.split(/[^a-z0-9]+/);
      return needle.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).every(function (w) {
        return w.length <= 2 ? words.indexOf(w) !== -1 : h.indexOf(w) !== -1;
      });
    }
    var hits = DATA.filter(function (p) {
      var text = [p.title, p.abstract, p.doi, p.area, p.discipline].concat(p.authors, p.institutions, p.keywords, p.areas, p.also, p.challenges.map(function (c) { return CHAL[c] || ''; })).join(' ');
      return (!q.get('q') || has(text, q.get('q'))) &&
        (!q.get('author') || has(p.authors.join(' '), q.get('author'))) &&
        (!q.get('institution') || has(p.institutions.join(' '), q.get('institution'))) &&
        (!q.get('discipline') || p.discipline === q.get('discipline') || p.also.indexOf(q.get('discipline')) !== -1) &&
        (!q.get('type') || p.type === q.get('type')) &&
        (!q.get('funder') || p.funder === q.get('funder')) &&
        (!q.get('challenge') || p.challenges.indexOf(q.get('challenge')) !== -1) &&
        (!q.get('collab') || p.collab);
    });
    var searched = ['q', 'author', 'institution', 'discipline', 'type', 'funder', 'challenge', 'collab'].some(function (k) { return q.get(k); });
    $('#result-count').textContent = !searched ? 'All ' + hits.length + ' sample preprints, newest first.' :
      hits.length === 0 ? 'No results. Try fewer words, or clear the filters.' :
      hits.length + (hits.length === 1 ? ' result' : ' results');
    results.innerHTML = hits.map(resultItem).join('');
  }

  /* Alerts */
  var af = $('#alerts-form');
  if (af) {
    var d = params().get('d');
    if (d) $$('input[name="d"]', af).forEach(function (c) { if (c.value === d) c.checked = true; });
    var ch = params().get('c');
    if (ch) $$('input[name="c"]', af).forEach(function (c) { if (c.value === ch) c.checked = true; });
    af.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('#alerts-error');
      var email = $('#alert-email').value.trim();
      var picked = $$('input[name="d"]:checked, input[name="c"]:checked', af).length;
      var msg = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Enter an email address, like name@example.com.' :
        picked === 0 ? 'Choose at least one challenge or discipline.' : '';
      err.textContent = msg; err.hidden = !msg;
      if (msg) return;
      af.innerHTML = '<div class="success" role="status"><h2 class="box-title">Alerts set up for ' + picked + ' topic' + (picked === 1 ? '' : 's') +
        '</h2><p>In the live service you would now receive an email asking you to confirm your alerts.</p>' +
        '<p><strong>This is a concept demonstration: no email address was stored or sent.</strong></p></div>';
    });
  }

  /* Submission wizard */
  var wizard = $('#wizard');
  if (wizard) {
    var step = 1, reached = 1;
    var labels = { 1: 'Continue to upload', 2: 'Continue to metadata', 3: 'Continue to contributors', 4: 'Review submission', 5: 'Submit for screening' };
    var next = $('#w-next'), back = $('#w-back'), werr = $('#wizard-error');
    var pre = params().get('challenge');
    if (pre) $$('input[name="challenge"]').forEach(function (c) { if (c.value === pre) c.checked = true; });
    function val(sel) { var el = $(sel); return el && el.value.trim(); }
    function go(n) {
      step = n; reached = Math.max(reached, n);
      $$('.wstep').forEach(function (s) { s.hidden = Number(s.getAttribute('data-step')) !== n; });
      $$('.step').forEach(function (b) {
        var k = Number(b.getAttribute('data-step'));
        if (k === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
        b.disabled = n === 6 || k > reached;
      });
      werr.hidden = true;
      back.hidden = n === 1 || n === 6;
      next.hidden = n === 6;
      next.textContent = labels[n] || '';
      if (n === 5) review();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    function review() {
      var file = $('#f-file').files[0];
      var people = $$('.contributor').map(function (f) {
        var name = [f.querySelector('[name="given"]').value, f.querySelector('[name="family"]').value].join(' ').trim() || '[not entered]';
        var roles = $$('input[name="role"]:checked', f).map(function (r) { return r.value; });
        return esc(name) + (roles.length ? ' (' + esc(roles.join(', ')) + ')' : '');
      });
      var rows = [
        ['Discipline', (val('#f-discipline') || '[not chosen]') + (val('#f-area') ? ' › ' + val('#f-area') : '') + (val('#f-also') ? '; also listed under ' + val('#f-also') : '')],
        ['Article type', val('#f-type')], ['Licence', val('#f-licence')],
        ['Funding', (val('#f-funder') || 'None declared') + (val('#f-grant') ? ', grant ' + val('#f-grant') : '')],
        ['Journal status', val('#f-journal-status') + (val('#f-journal') ? ': ' + val('#f-journal') : '')],
        ['Manuscript', file ? file.name : 'No file chosen'],
        ['Title', val('#f-title') || '[not entered]'],
        ['Abstract', (val('#f-abstract') || '[not entered]').slice(0, 400)],
        ['Keywords', val('#f-keywords') || '[not entered]'],
        ["Nigeria's challenges", $$('input[name="challenge"]:checked').map(function (c) { return CHAL[c.value]; }).join('; ') || 'None linked'],
        ['Summary for non-specialists', val('#f-plain') || '[not entered]'],
        ['Data availability', val('#f-data') || '[not entered]'],
        ['Code availability', val('#f-code') || '[not entered]'],
        ['Analysis', (val('#f-analysis') || 'Not stated') + (val('#f-prereg') ? ', pre-registered: ' + val('#f-prereg') : '')],
        ['Collaboration', $('#f-collab').checked ? 'Open to collaboration' + (val('#f-seeking') ? ': ' + val('#f-seeking') : '') : 'Not requested']
      ];
      $('#review').innerHTML = rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') +
        '<div><dt>Contributors</dt><dd>' + people.join('<br>') + '</dd></div>';
    }
    next.addEventListener('click', function () {
      if (step === 1) {
        var unticked = $$('input[name="decl"]').filter(function (c) { return !c.checked; }).length;
        var nch = $$('input[name="challenge"]:checked').length;
        if (!unticked && nch > 3) {
          werr.textContent = 'Choose up to three challenges. ' + nch + ' are ticked.';
          werr.hidden = false; werr.scrollIntoView({ block: 'center' });
          return;
        }
        if (unticked) {
          werr.textContent = 'Tick all five declarations to continue. ' + unticked + ' still to tick.';
          werr.hidden = false; werr.focus && werr.scrollIntoView({ block: 'center' });
          return;
        }
      }
      if (step === 5) { go(6); say('Concept demonstration: nothing has been submitted.'); return; }
      go(step + 1);
    });
    back.addEventListener('click', function () { go(step - 1); });
    $$('.step').forEach(function (b) {
      b.addEventListener('click', function () { var k = Number(b.getAttribute('data-step')); if (k <= reached) go(k); });
    });
    $('#add-contributor').addEventListener('click', function () {
      var list = $('#contributors');
      var copy = list.querySelector('.contributor').cloneNode(true);
      $$('input', copy).forEach(function (i) { if (i.type === 'checkbox') i.checked = false; else i.value = ''; });
      copy.querySelector('legend').textContent = 'Contributor ' + (list.children.length + 1);
      list.appendChild(copy);
      copy.querySelector('input').focus();
    });
    go(1);
  }

  /* Reports */
  var rtable = $('#r-table');
  if (rtable) {
    var NAMES = { institution: 'Institution', funder: 'Funder', discipline: 'Discipline', challenge: 'Challenge' };
    var lastRows = [];
    function build() {
      var group = $('#r-group').value, funder = $('#r-funder').value;
      var recs = DATA.filter(function (p) { return !funder || p.funder === funder; });
      var keys = {};
      recs.forEach(function (p) {
        var ks = group === 'institution' ? p.institutions : group === 'funder' ? [p.funder || 'No funder declared'] : group === 'challenge' ? (p.challenges.length ? p.challenges.map(function (c) { return CHAL[c]; }) : ['No challenge linked']) : [p.discipline].concat(p.also);
        ks.forEach(function (k) { (keys[k] = keys[k] || []).push(p); });
      });
      function line(label, list) {
        return [label, list.length, list.filter(function (p) { return p.funder; }).length,
          list.filter(function (p) { return p.funder === 'TETFund'; }).length, 0, 'n/a'];
      }
      lastRows = Object.keys(keys).sort().map(function (k) { return line(k, keys[k]); });
      var total = line('All ' + (group === 'institution' ? 'institutions' : group === 'funder' ? 'funders' : group === 'challenge' ? 'challenges' : 'disciplines'), recs);
      var head = [NAMES[group], 'Preprints posted', 'With funder declared', 'TETFund-funded', 'Later published in a journal', 'Median days to journal publication'];
      rtable.innerHTML = '<thead><tr>' + head.map(function (h, i) { return '<th scope="col"' + (i ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
        lastRows.concat([total]).map(function (r, idx) {
          return '<tr' + (idx === lastRows.length ? ' class="total"' : '') + '>' + r.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody>';
      lastRows.head = head; lastRows.total = total;
      $('#r-title').textContent = 'Summary by ' + group + (funder ? ' (' + funder + ' only)' : '');
    }
    $('#report-form').addEventListener('submit', function (e) { e.preventDefault(); build(); });
    $('#r-group').addEventListener('change', build);
    $('#r-funder').addEventListener('change', build);
    $('#r-csv').addEventListener('click', function () {
      var rows = [lastRows.head].concat(lastRows, [lastRows.total]);
      var csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
      download('nigeriarxiv-report.csv', csv, 'text/csv');
    });
    build();
  }
})();

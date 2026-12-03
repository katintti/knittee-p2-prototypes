/* Knittee P2 – yhteinen sovelluskuori A:lle ja B:lle.
   Lista, uuden mallin luonti (mitoitus mukana), esikatselu, tallennus, luonnos ja testiloki ovat samat.
   Prototyypit eroavat vain editorin täyttötavassa (P1 kohta 4, vaihe 3): A = ruutu ruudulta, B = moduulit ja toistot. */
(function () {
  'use strict';
  var KT = window.KT, esc = KT.esc;

  KT.start = function (cfg) {
    var store = KT.createStore(cfg.storeKey);
    var log = store.log;
    var app = document.getElementById('app');
    var first = true;
    var S = { draft: null, dirty: false, history: null, saveState: 'idle', strokeOpen: false, strokeN: 0, strokeLabel: '', timer: null };
    var editorInst = null;

    var d0 = store.getDraft();
    if (d0 && d0.pattern) { S.draft = d0.pattern; S.dirty = true; S.history = KT.History(50); }

    /* ---------- Yleiset ---------- */
    function render(html, title) {
      app.innerHTML = html;
      document.title = title + ' – Knittee ' + cfg.proto;
      window.scrollTo(0, 0);
      var h1 = app.querySelector('h1');
      if (h1 && !first) { h1.setAttribute('tabindex', '-1'); h1.focus(); }
      first = false;
    }
    function shell(inner, back, wide) {
      return '<header class="appbar"><div class="appbar-in">' +
        (back ? '<a class="back" id="back" href="' + back.href + '"><span aria-hidden="true">‹&nbsp;</span>' + esc(back.text) + '</a>' : '') +
        '<span class="brand">Knittee</span></div></header>' +
        '<main id="main" tabindex="-1"' + (wide ? ' class="wide"' : '') + '>' + inner +
        '<p class="vers">Prototyyppi ' + cfg.proto + ' · versio ' + cfg.version + ' · kuvitteellinen testidata</p></main>';
    }
    function setDraft(p, dirty) {
      S.draft = p; S.dirty = dirty; S.history = KT.History(50); S.saveState = 'idle';
      if (dirty) store.setDraft(p); else store.clearDraft();
    }
    function flush() { if (S.timer) { clearTimeout(S.timer); S.timer = null; } if (S.draft && S.dirty) store.setDraft(S.draft); }
    window.addEventListener('pagehide', flush);
    function touch() {
      S.dirty = true;
      if (!S.timer) S.timer = setTimeout(function () { S.timer = null; if (S.draft && S.dirty) store.setDraft(S.draft); }, 250);
      updateStatus();
    }

    /* ---------- Lista ---------- */
    function home() {
      log.event('lista');
      var models = store.list();
      var resume = '';
      if (S.draft && S.dirty) {
        resume = '<div class="banner info" role="group" aria-labelledby="rs-t"><p id="rs-t"><strong>Jatka keskeneräistä mallia?</strong> Mallissa ”' + esc(S.draft.name) + '” on tallentamattomia muutoksia.</p>' +
          '<div class="actions"><button class="btn" id="rs-yes" type="button">Jatka</button><button class="btn secondary" id="rs-no" type="button">Hylkää</button></div></div>';
      }
      var body = models.length
        ? '<ul class="cards">' + models.map(function (m) {
          return '<li><a class="card" href="#/avaa/' + m.id + '"><strong>' + esc(m.name) + '</strong><span>' + m.cols + ' × ' + m.rows + ' ruutua · ' + esc(KT.sizeText(m, 1, 1)) + '</span></a></li>';
        }).join('') + '</ul>'
        : '<div class="empty-state"><p><strong>Ei vielä malleja.</strong></p><p>Luo ensimmäinen kirjoneulemalli napilla alla.</p></div>';
      render(shell('<h1>Omat mallit</h1>' + resume + body + '<a class="btn block" href="#/uusi">Luo uusi malli</a>'), 'Omat mallit');
      var y = document.getElementById('rs-yes'), n = document.getElementById('rs-no');
      if (y) y.addEventListener('click', function () { log.event('jatka-luonnos'); location.hash = '#/muokkaa'; });
      if (n) n.addEventListener('click', function () { log.event('hylkaa-luonnos'); store.clearDraft(); S.draft = null; S.dirty = false; home(); });
    }

    function openSaved(id) {
      var m = store.get(id);
      if (!m) { location.replace('#/'); return; }
      log.event('avaa-tallennettu');
      setDraft(m, false);
      history.replaceState(null, '', '#/muokkaa');
      route();
    }

    /* ---------- Luonti ---------- */
    function create() {
      log.event('luonti');
      var colorBoxes = KT.COLORS.map(function (c) {
        var on = c.id === 'punainen' || c.id === 'valkoinen';
        return '<label class="pick"><input type="checkbox" name="color" value="' + c.id + '"' + (on ? ' checked' : '') + '><span class="lbl"><span class="sw" aria-hidden="true" style="background:' + c.hex + ';color:' + c.ink + '">' + c.symbol + '</span>' + c.name + '</span></label>';
      }).join('');
      function num(id, label, val, min, max) {
        return '<div class="field"><label for="' + id + '">' + label + '</label><input id="' + id + '" class="input" type="number" inputmode="numeric" min="' + min + '" max="' + max + '" value="' + val + '"></div>';
      }
      render(shell('<h1>Luo uusi malli</h1><div id="errs"></div>' +
        '<form id="cf" novalidate>' +
        '<div class="field"><label for="name">Mallin nimi</label><p class="hint" id="name-h">Esimerkiksi Pipo.</p><input id="name" class="input" type="text" maxlength="40" autocomplete="off" aria-describedby="name-h"></div>' +
        '<fieldset><legend>Koko</legend><p class="hint">Silmukoita vaakasuunnassa ja kerroksia pystysuunnassa. Enintään 60 × 60.</p><div class="row2">' + num('cols', 'Silmukat (sarakkeet)', 20, 4, 60) + num('rows', 'Kerrokset (rivit)', 20, 4, 60) + '</div></fieldset>' +
        '<fieldset><legend>Mitoitus</legend><p class="hint">Neulenäytteesi mitat 10 cm:n matkalla. Voit jättää oletukset ennalleen.</p><div class="row2">' + num('st', 'Silmukkaa / 10 cm', 36, 10, 60) + num('rw', 'Kerrosta / 10 cm', 52, 10, 90) + '</div>' +
        '<p id="sizeline" class="status" aria-live="polite"></p></fieldset>' +
        '<fieldset id="colors"><legend>Värit</legend><p class="hint">Valitse 2–4 väriä. Pohjaväri on valkoinen, jos se on valittuna.</p><div class="chips-row">' + colorBoxes + '</div></fieldset>' +
        '<div class="actions"><a class="btn secondary" href="#/">Peruuta</a><button class="btn" type="submit">Luo malli</button></div></form>'), 'Luo uusi malli');

      var form = document.getElementById('cf');
      function read() {
        return {
          name: document.getElementById('name').value.trim(),
          cols: parseInt(document.getElementById('cols').value, 10), rows: parseInt(document.getElementById('rows').value, 10),
          st: parseInt(document.getElementById('st').value, 10), rw: parseInt(document.getElementById('rw').value, 10),
          colors: Array.prototype.map.call(form.querySelectorAll('input[name="color"]:checked'), function (i) { return i.value; })
        };
      }
      function sizeLine() {
        var v = read(), el = document.getElementById('sizeline');
        if (v.cols >= 4 && v.rows >= 4 && v.st >= 10 && v.rw >= 10) el.textContent = 'Valmis kuvio on ' + KT.sizeText(v, 1, 1) + '.'; else el.textContent = '';
      }
      form.addEventListener('input', sizeLine); sizeLine();
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = read(), errs = [];
        if (!v.name) errs.push({ id: 'name', msg: 'Anna mallille nimi' });
        if (!(v.cols >= 4 && v.cols <= 60)) errs.push({ id: 'cols', msg: 'Sarakkeiden määrän pitää olla 4–60' });
        if (!(v.rows >= 4 && v.rows <= 60)) errs.push({ id: 'rows', msg: 'Rivien määrän pitää olla 4–60' });
        if (!(v.st >= 10 && v.st <= 60)) errs.push({ id: 'st', msg: 'Silmukkatiheyden pitää olla 10–60' });
        if (!(v.rw >= 10 && v.rw <= 90)) errs.push({ id: 'rw', msg: 'Kerrostiheyden pitää olla 10–90' });
        if (v.colors.length < 2) errs.push({ id: 'colors', msg: 'Valitse vähintään kaksi väriä' });
        showErrors(errs);
        if (errs.length) return;
        log.event('malli-luotu');
        setDraft(KT.newPattern(v), true);
        location.hash = '#/muokkaa';
      });
    }
    function showErrors(errs) {
      app.querySelectorAll('.error').forEach(function (n) { n.remove(); });
      app.querySelectorAll('[aria-invalid]').forEach(function (n) { n.removeAttribute('aria-invalid'); });
      var box = document.getElementById('errs'); box.innerHTML = '';
      if (!errs.length) return;
      errs.forEach(function (er) {
        var el = document.getElementById(er.id), host = el.closest('.field') || el;
        var p = document.createElement('p'); p.className = 'error'; p.id = 'err-' + er.id; p.textContent = er.msg; host.appendChild(p);
        if (el.tagName === 'INPUT') { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', ((el.getAttribute('aria-describedby') || '') + ' err-' + er.id).trim()); }
      });
      box.innerHTML = '<div class="error-summary" role="alert" tabindex="-1" id="esum"><h2>Korjaa ' + errs.length + (errs.length === 1 ? ' asia' : ' asiaa') + '</h2><ul>' +
        errs.map(function (er) { return '<li><a href="#" data-for="' + er.id + '">' + esc(er.msg) + '</a></li>'; }).join('') + '</ul></div>';
      box.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function (e) { e.preventDefault(); var t = document.getElementById(a.getAttribute('data-for')); if (t) { var f = t.querySelector ? t.querySelector('input') : null; (t.tagName === 'INPUT' ? t : f || t).focus(); } });
      });
      document.getElementById('esum').focus();
    }

    /* ---------- Editori (kuori) ---------- */
    function updateStatus() {
      var st = document.getElementById('status'); if (!st || !S.draft) return;
      var t = S.saveState === 'saving' ? 'Tallennetaan…' : S.dirty ? 'Tallentamattomia muutoksia.' : S.draft.id ? 'Malli tallennettu.' : 'Ei vielä tallennettu.';
      if (st.textContent !== t) st.textContent = t;
      var u = document.getElementById('undo'), r = document.getElementById('redo'), s = document.getElementById('save');
      if (u) u.disabled = !S.history.canUndo();
      if (r) r.disabled = !S.history.canRedo();
      if (s) { s.disabled = S.saveState === 'saving'; s.textContent = S.saveState === 'saving' ? 'Tallennetaan…' : 'Tallenna'; }
    }
    function message(t) {
      var m = document.getElementById('msg'); if (!m) return;
      m.textContent = ''; setTimeout(function () { m.textContent = t; }, 30);
    }
    function changeCells(list, label) {
      var p = S.draft, changed = [];
      list.forEach(function (x) {
        var row = p.cells[x[0]];
        if (row && row[x[1]] !== undefined && row[x[1]] !== x[2]) changed.push(x);
      });
      if (!changed.length) return 0;
      if (!S.strokeOpen) { S.history.push(p.cells); S.strokeOpen = true; S.strokeLabel = label || 'piirto'; S.strokeN = 0; }
      changed.forEach(function (x) { p.cells[x[0]][x[1]] = x[2]; });
      S.strokeN += changed.length;
      touch();
      return changed.length;
    }
    function endStroke() {
      if (S.strokeOpen) { log.event(S.strokeLabel, S.strokeN); }
      S.strokeOpen = false; S.strokeN = 0;
      updateStatus();
    }

    function save() {
      if (S.saveState === 'saving') return;
      S.saveState = 'saving'; log.event('tallennus-yritys');
      var err = document.getElementById('saveerr'); if (err) err.innerHTML = '';
      updateStatus();
      store.save(S.draft).then(function (m) {
        S.draft.id = m.id; S.draft.updatedAt = m.updatedAt; S.dirty = false;
        if (S.timer) { clearTimeout(S.timer); S.timer = null; }
        store.clearDraft(); S.saveState = 'ok'; log.event('tallennus-ok');
        updateStatus(); message('Malli tallennettu.');
      }, function () {
        S.saveState = 'error'; log.event('tallennus-virhe');
        var e2 = document.getElementById('saveerr');
        if (e2) e2.innerHTML = '<div class="banner err" role="alert">Tallennus epäonnistui. Malli on edelleen muokattavissa. Yritä tallentaa uudelleen.</div>';
        updateStatus();
      });
    }

    function editor() {
      if (!S.draft) { location.replace('#/'); return; }
      var p = S.draft;
      log.event('editori');
      render(shell('<h1>' + esc(p.name) + '</h1>' +
        '<p class="meta">' + p.cols + ' × ' + p.rows + ' ruutua · ' + p.st + ' silmukkaa ja ' + p.rw + ' kerrosta / 10 cm · valmis koko ' + esc(KT.sizeText(p, 1, 1)) + '</p>' +
        '<div id="confirm"></div><p id="status" class="status" role="status"></p><div id="saveerr"></div><p id="msg" class="msg" role="status"></p>' +
        '<div class="editor-layout"><section id="tools" class="tools" aria-label="Työkalut"></section><section id="gridhost" aria-label="Ruudukko"></section></div>' +
        '<div class="actionbar" role="group" aria-label="Toiminnot">' +
        '<button class="btn secondary" id="undo" type="button">Kumoa</button>' +
        '<button class="btn secondary" id="redo" type="button" aria-label="Tee uudelleen">Uudelleen</button>' +
        '<a class="btn secondary" id="prev" href="#/esikatselu">Esikatselu</a>' +
        '<button class="btn" id="save" type="button">Tallenna</button></div>',
        { href: '#/', text: 'Malleihin' }, true), p.name);

      var api = {
        getPattern: function () { return S.draft; },
        changeCells: changeCells, endStroke: endStroke, message: message
      };
      editorInst = cfg.editor.mount(document.getElementById('tools'), document.getElementById('gridhost'), api);
      updateStatus();

      document.getElementById('undo').addEventListener('click', function () {
        var prev = S.history.undo(S.draft.cells);
        if (prev) { S.draft.cells = prev; touch(); editorInst.refresh(); log.event('kumoa'); message('Kumottu.'); }
      });
      document.getElementById('redo').addEventListener('click', function () {
        var nxt = S.history.redo(S.draft.cells);
        if (nxt) { S.draft.cells = nxt; touch(); editorInst.refresh(); log.event('uudelleen'); message('Tehty uudelleen.'); }
      });
      document.getElementById('save').addEventListener('click', save);
      document.getElementById('back').addEventListener('click', function (e) {
        if (!S.dirty) return;
        e.preventDefault();
        var c = document.getElementById('confirm');
        c.innerHTML = '<div class="banner warn" role="group" aria-labelledby="cf-t"><p id="cf-t"><strong>Mallissa on tallentamattomia muutoksia.</strong> Voit tallentaa ne alapalkista. Jos poistut nyt, keskeneräinen malli säilyy luonnoksena.</p>' +
          '<div class="actions"><button class="btn secondary" id="cf-leave" type="button">Poistu tallentamatta</button><button class="btn" id="cf-stay" type="button">Jää muokkaamaan</button></div></div>';
        document.getElementById('cf-stay').focus();
        document.getElementById('cf-stay').addEventListener('click', function () { c.innerHTML = ''; document.getElementById('save').focus(); });
        document.getElementById('cf-leave').addEventListener('click', function () { log.event('poistu-tallentamatta'); flush(); location.hash = '#/'; });
      });
    }

    /* ---------- Esikatselu ---------- */
    function preview() {
      if (!S.draft) { location.replace('#/'); return; }
      log.event('esikatselu');
      var p = S.draft, counts = KT.countColors(p), total = p.cols * p.rows;
      render(shell('<h1>Esikatselu</h1><p class="meta">' + esc(p.name) + (S.dirty ? ' · sisältää tallentamattomat muutokset' : '') + '</p>' +
        '<figure class="preview-fig"><div id="pv"></div><figcaption>Kuvio toistuu esikatselussa 2 × 2 kertaa. Katkoviiva rajaa yhden kuvion. Ruudut ovat leveämpiä kuin korkeita, koska silmukka on leveämpi kuin korkea.</figcaption></figure>' +
        '<h2>Mitat</h2><ul class="counts">' +
        '<li>Yksi kuvio: ' + p.cols + ' silmukkaa × ' + p.rows + ' kerrosta, ' + esc(KT.sizeText(p, 1, 1)) + '.</li>' +
        '<li>Esikatselun toisto 2 × 2: ' + esc(KT.sizeText(p, 2, 2)) + '.</li>' +
        '<li>Mitoitus: 10 cm = ' + p.st + ' silmukkaa ja ' + p.rw + ' kerrosta.</li></ul>' +
        '<h2>Värit</h2><ul class="counts">' + p.colors.map(function (id) {
          var c = KT.color(id);
          return '<li>' + c.symbol + ' ' + c.name + ': ' + counts[id] + ' ruutua (' + Math.round(counts[id] / total * 100) + ' %)</li>';
        }).join('') + '</ul>' +
        '<div class="actions"><a class="btn" href="#/muokkaa">Takaisin muokkaukseen</a></div>',
        { href: '#/muokkaa', text: 'Muokkaus' }), 'Esikatselu');
      KT.renderPreview(document.getElementById('pv'), p, 2, 2);
    }

    /* ---------- Testiloki (vain testin vetäjälle, ei linkitetty käyttöliittymästä) ---------- */
    function logView() {
      var ev = log.all(), t0 = ev.length ? ev[0].t : 0;
      function cnt(n) { return ev.filter(function (x) { return x.e === n; }).length; }
      function sum(names) { return ev.filter(function (x) { return names.indexOf(x.e) >= 0; }).reduce(function (a, x) { return a + x.n; }, 0); }
      var lines = [
        ['Kumoa-painalluksia', cnt('kumoa')], ['Uudelleen-painalluksia', cnt('uudelleen')],
        ['Muutettuja ruutuja yhteensä', sum(['piirto', 'taytto', 'moduuli'])],
        ['Piirtoliikkeitä (A: piirto tai täyttö, B: ruututaso)', cnt('piirto') + cnt('taytto')], ['Moduulisijoituksia (B)', cnt('moduuli')],
        ['Esikatselun avauksia', cnt('esikatselu')], ['Tallennusyrityksiä', cnt('tallennus-yritys')],
        ['Tallennus onnistui / epäonnistui', cnt('tallennus-ok') + ' / ' + cnt('tallennus-virhe')],
        ['Poistumisvahvistuksia (poistu tallentamatta)', cnt('poistu-tallentamatta')]
      ];
      var summary = 'Prototyyppi ' + cfg.proto + ' (' + cfg.version + ')\n' + lines.map(function (l) { return l[0] + ': ' + l[1]; }).join('\n');
      render(shell('<h1>Testiloki</h1><p>Vain testin vetäjälle. Lue luvut ennen kuin nollaat datan osoitteella <code>?reset=1</code>. Loki on vain tässä selaimessa.</p>' +
        '<table class="logtable"><tbody>' + lines.map(function (l) { return '<tr><th scope="row">' + esc(l[0]) + '</th><td>' + esc(l[1]) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<h2>Tapahtumat</h2>' + (ev.length ? '<table class="logtable"><thead><tr><th scope="col">Aika (s)</th><th scope="col">Tapahtuma</th><th scope="col">Ruutuja</th></tr></thead><tbody>' +
          ev.map(function (x) { return '<tr><td>' + Math.round((x.t - t0) / 1000) + '</td><td>' + esc(x.e) + '</td><td>' + (x.n || '') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p>Ei tapahtumia.</p>') +
        '<div class="actions"><button class="btn secondary" id="cp" type="button">Kopioi yhteenveto</button><button class="btn secondary" id="clr" type="button">Tyhjennä loki</button><a class="btn" href="#/">Takaisin</a></div>'), 'Testiloki');
      document.getElementById('cp').addEventListener('click', function () { try { navigator.clipboard.writeText(summary); } catch (e) { /* ei leikepöytää */ } });
      document.getElementById('clr').addEventListener('click', function () { log.clear(); logView(); });
    }

    /* ---------- Reititys ---------- */
    function route() {
      if (editorInst && editorInst.destroy) editorInst.destroy();
      editorInst = null;
      var parts = location.hash.replace(/^#\/?/, '').split('/');
      switch (parts[0]) {
        case 'uusi': create(); break;
        case 'avaa': openSaved(parts[1]); break;
        case 'muokkaa': editor(); break;
        case 'esikatselu': preview(); break;
        case 'loki': logView(); break;
        default: home();
      }
    }
    window.addEventListener('hashchange', route);
    route();
  };
})();

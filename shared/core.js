/* Knittee P2 – yhteinen ydin: värit, mallin rakenne, mitat, mock-tallennus, historia ja testiloki.
   Kaikki data on synteettistä ja pysyy vain selaimessa (localStorage). Nollaus: ?reset=1 */
(function () {
  'use strict';
  var KT = window.KT = window.KT || {};

  /* Kuvion värit: nimi + symboli, jotta väri ei ole ainoa tieto (WCAG 1.4.1) */
  KT.COLORS = [
    { id: 'punainen', name: 'Punainen', symbol: '●', hex: '#B3261E', ink: '#FFFFFF' },
    { id: 'valkoinen', name: 'Valkoinen', symbol: '○', hex: '#FFFFFF', ink: '#1F2933' },
    { id: 'sininen', name: 'Sininen', symbol: '■', hex: '#1F4E8C', ink: '#FFFFFF' },
    { id: 'keltainen', name: 'Keltainen', symbol: '▲', hex: '#E8B100', ink: '#1F2933' }
  ];
  KT.color = function (id) {
    for (var i = 0; i < KT.COLORS.length; i++) { if (KT.COLORS[i].id === id) return KT.COLORS[i]; }
    return KT.COLORS[1];
  };

  KT.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  KT.clone = clone;
  function clone2D(a) { return a.map(function (r) { return r.slice(); }); }
  function uid() { return 'm' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }

  /* Mitat: silmukkatiheys = silmukkaa / 10 cm, kerrostiheys = kerrosta / 10 cm.
     Silmukka on leveämpi kuin korkea: leveys 10/st cm, korkeus 10/rw cm. */
  KT.sizeCm = function (cols, rows, st, rw) { return { w: cols / st * 10, h: rows / rw * 10 }; };
  KT.fmtCm = function (n) { return (Math.round(n * 10) / 10).toFixed(1).replace('.', ','); };
  KT.sizeText = function (p, tilesX, tilesY) {
    var s = KT.sizeCm(p.cols * tilesX, p.rows * tilesY, p.st, p.rw);
    return 'noin ' + KT.fmtCm(s.w) + ' × ' + KT.fmtCm(s.h) + ' cm';
  };

  KT.newPattern = function (o) {
    var bg = o.colors.indexOf('valkoinen') >= 0 ? 'valkoinen' : o.colors[0];
    var cells = [];
    for (var r = 0; r < o.rows; r++) {
      var row = [];
      for (var c = 0; c < o.cols; c++) row.push(bg);
      cells.push(row);
    }
    return { id: null, name: o.name, cols: o.cols, rows: o.rows, st: o.st, rw: o.rw, colors: o.colors.slice(), bg: bg, cells: cells, updatedAt: 0 };
  };

  KT.countColors = function (p) {
    var n = {};
    p.colors.forEach(function (id) { n[id] = 0; });
    p.cells.forEach(function (row) { row.forEach(function (id) { n[id] = (n[id] || 0) + 1; }); });
    return n;
  };

  KT.paletteHTML = function (p, name, selected) {
    return '<div class="chips-row">' + p.colors.map(function (id) {
      var c = KT.color(id);
      return '<label class="pick"><input type="radio" name="' + name + '" value="' + id + '"' + (id === selected ? ' checked' : '') + '>' +
        '<span class="lbl"><span class="sw" aria-hidden="true" style="background:' + c.hex + ';color:' + c.ink + '">' + c.symbol + '</span>' + c.name + '</span></label>';
    }).join('') + '</div>';
  };

  /* Kumoa ja tee uudelleen: otokset ruudukosta */
  KT.History = function (limit) {
    var undo = [], redo = [];
    return {
      push: function (cells) { undo.push(clone2D(cells)); if (undo.length > limit) undo.shift(); redo.length = 0; },
      undo: function (cur) { if (!undo.length) return null; redo.push(clone2D(cur)); return undo.pop(); },
      redo: function (cur) { if (!redo.length) return null; undo.push(clone2D(cur)); return redo.pop(); },
      canUndo: function () { return undo.length > 0; },
      canRedo: function () { return redo.length > 0; }
    };
  };

  /* Mock-rajapinta: viive ja valinnainen simuloitu virhe (?tallennusvirhe=1 epäonnistuttaa ensimmäisen tallennuksen) */
  KT.createStore = function (key) {
    var params = new URLSearchParams(location.search);
    var K = { models: key + ':models', draft: key + ':draft', log: key + ':log' };
    if (params.get('reset') === '1') {
      [K.models, K.draft, K.log].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { /* ei tallennusta */ } });
      params.delete('reset');
      var q = params.toString();
      history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
    }
    var failLeft = params.get('tallennusvirhe') === '1' ? 1 : 0;
    var mem = {};
    function read(k, fallback) {
      try { var raw = localStorage.getItem(k); if (raw) return JSON.parse(raw); } catch (e) { /* käytetään muistia */ }
      return mem[k] !== undefined ? JSON.parse(mem[k]) : fallback;
    }
    function write(k, v) {
      var s = JSON.stringify(v); mem[k] = s;
      try { localStorage.setItem(k, s); } catch (e) { /* muisti riittää istunnolle */ }
    }
    function del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { /* ei tallennusta */ } }

    return {
      list: function () { return read(K.models, []).sort(function (a, b) { return b.updatedAt - a.updatedAt; }); },
      get: function (id) { var l = read(K.models, []); for (var i = 0; i < l.length; i++) { if (l[i].id === id) return clone(l[i]); } return null; },
      save: function (p) {
        return new Promise(function (resolve, reject) {
          setTimeout(function () {
            if (failLeft > 0) { failLeft--; reject(new Error('simuloitu virhe')); return; }
            var l = read(K.models, []), m = clone(p), found = false;
            if (!m.id) m.id = uid();
            m.updatedAt = Date.now();
            for (var i = 0; i < l.length; i++) { if (l[i].id === m.id) { l[i] = m; found = true; } }
            if (!found) l.push(m);
            write(K.models, l);
            resolve(clone(m));
          }, 700);
        });
      },
      getDraft: function () { return read(K.draft, null); },
      setDraft: function (p) { write(K.draft, { pattern: p, savedAt: Date.now() }); },
      clearDraft: function () { del(K.draft); },
      log: {
        event: function (name, n) { var l = read(K.log, []); l.push({ t: Date.now(), e: name, n: n || 0 }); write(K.log, l); },
        all: function () { return read(K.log, []); },
        clear: function () { del(K.log); }
      }
    };
  };
})();

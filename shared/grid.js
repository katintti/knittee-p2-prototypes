/* Knittee P2 – ruudukkokomponentti (role="grid") ja esikatselu (SVG). Yhteinen A:lle ja B:lle. */
(function () {
  'use strict';
  var KT = window.KT;

  /* opts: getPattern(), onStart(), onActivate(r, c, via), onDrag(r, c), onEnd()
     via: 'key' | 'tap' | 'pointer'. Vetäminen on vain hiirellä ja kynällä; kosketuksella napautus (WCAG 2.5.7). */
  KT.Grid = function (host, opts) {
    var pat = opts.getPattern();
    var cols = pat.cols, rows = pat.rows;
    var html = ['<div class="grid-scroll"><div class="grid" role="grid" aria-label="Kuvioruudukko, ' + cols + ' saraketta ja ' + rows +
      ' riviä. Liiku nuolinäppäimillä, täytä välilyönnillä." aria-rowcount="' + rows + '" aria-colcount="' + cols + '">'];
    for (var r = 0; r < rows; r++) {
      html.push('<div class="grow" role="row" aria-rowindex="' + (r + 1) + '">');
      for (var c = 0; c < cols; c++) {
        html.push('<div class="cell" role="gridcell" tabindex="-1" data-r="' + r + '" data-c="' + c + '" aria-colindex="' + (c + 1) + '"></div>');
      }
      html.push('</div>');
    }
    html.push('</div></div>');
    host.innerHTML = html.join('');

    var grid = host.querySelector('.grid');
    var cellEls = [];
    var list = host.querySelectorAll('.cell');
    for (r = 0; r < rows; r++) { cellEls.push([]); for (c = 0; c < cols; c++) cellEls[r].push(list[r * cols + c]); }
    var cache = [];
    for (r = 0; r < rows; r++) cache.push(new Array(cols));
    var active = { r: 0, c: 0 };
    cellEls[0][0].tabIndex = 0;

    function refresh() {
      var p = opts.getPattern();
      for (var rr = 0; rr < rows; rr++) {
        for (var cc = 0; cc < cols; cc++) {
          var id = p.cells[rr][cc];
          if (cache[rr][cc] !== id) {
            var col = KT.color(id), el = cellEls[rr][cc];
            el.style.background = col.hex; el.style.color = col.ink; el.textContent = col.symbol;
            el.setAttribute('aria-label', 'Rivi ' + (rr + 1) + ', sarake ' + (cc + 1) + ', ' + col.name.toLowerCase());
            cache[rr][cc] = id;
          }
        }
      }
    }
    function setActive(rr, cc) {
      cellEls[active.r][active.c].tabIndex = -1;
      active = { r: rr, c: cc };
      cellEls[rr][cc].tabIndex = 0;
    }
    function focusCell(rr, cc) { setActive(rr, cc); cellEls[rr][cc].focus(); }
    function cellOf(el) { var t = el && el.closest ? el.closest('.cell') : null; return t ? { r: +t.dataset.r, c: +t.dataset.c } : null; }
    function run(rr, cc, via) { opts.onStart && opts.onStart(); opts.onActivate(rr, cc, via); opts.onEnd && opts.onEnd(); }

    grid.addEventListener('keydown', function (e) {
      var t = cellOf(e.target); if (!t) return;
      var nr = t.r, nc = t.c;
      if (e.key === 'ArrowRight') nc = Math.min(cols - 1, nc + 1);
      else if (e.key === 'ArrowLeft') nc = Math.max(0, nc - 1);
      else if (e.key === 'ArrowDown') nr = Math.min(rows - 1, nr + 1);
      else if (e.key === 'ArrowUp') nr = Math.max(0, nr - 1);
      else if (e.key === 'Home') nc = 0;
      else if (e.key === 'End') nc = cols - 1;
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); run(t.r, t.c, 'key'); return; }
      else return;
      e.preventDefault();
      focusCell(nr, nc);
    });
    grid.addEventListener('focusin', function (e) { var t = cellOf(e.target); if (t && (t.r !== active.r || t.c !== active.c)) setActive(t.r, t.c); });

    var dragging = false, last = null, suppressClick = false;
    grid.addEventListener('pointerdown', function (e) {
      if ((e.pointerType !== 'mouse' && e.pointerType !== 'pen') || e.button !== 0) return;
      var t = cellOf(e.target); if (!t) return;
      dragging = true; suppressClick = true; last = t.r + ',' + t.c;
      opts.onStart && opts.onStart();
      opts.onActivate(t.r, t.c, 'pointer');
      setActive(t.r, t.c);
    });
    grid.addEventListener('pointermove', function (e) {
      if (!dragging || !opts.onDrag) return;
      var t = cellOf(document.elementFromPoint(e.clientX, e.clientY)); if (!t) return;
      var k = t.r + ',' + t.c; if (k === last) return;
      last = k; opts.onDrag(t.r, t.c);
    });
    function endDrag() {
      if (dragging) { dragging = false; opts.onEnd && opts.onEnd(); }
      setTimeout(function () { suppressClick = false; }, 0);
    }
    document.addEventListener('pointerup', endDrag);
    document.addEventListener('pointercancel', endDrag);
    grid.addEventListener('click', function (e) {
      if (suppressClick) { suppressClick = false; return; }
      var t = cellOf(e.target); if (!t) return;
      setActive(t.r, t.c);
      run(t.r, t.c, 'tap');
    });

    refresh();
    return {
      refresh: refresh, focusCell: focusCell,
      destroy: function () { document.removeEventListener('pointerup', endDrag); document.removeEventListener('pointercancel', endDrag); }
    };
  };

  /* Esikatselu: kuvio toistettuna tilesX × tilesY kertaa silmukan mittasuhteilla.
     Ruudun leveys : korkeus = kerrostiheys : silmukkatiheys (silmukka on leveämpi kuin korkea). */
  KT.renderPreview = function (host, p, tilesX, tilesY) {
    var cw = p.rw / 2, ch = p.st / 2;
    var W = p.cols * cw, H = p.rows * ch;
    var paths = {};
    for (var r = 0; r < p.rows; r++) {
      for (var c = 0; c < p.cols; c++) {
        var id = p.cells[r][c];
        paths[id] = (paths[id] || '') + 'M' + (c * cw) + ' ' + (r * ch) + 'h' + cw + 'v' + ch + 'h-' + cw + 'z';
      }
    }
    var defs = '<defs><g id="tile">' + Object.keys(paths).map(function (id) {
      return '<path d="' + paths[id] + '" fill="' + KT.color(id).hex + '"/>';
    }).join('') + '</g></defs>';
    var uses = '', frames = '';
    for (var ty = 0; ty < tilesY; ty++) {
      for (var tx = 0; tx < tilesX; tx++) {
        uses += '<use href="#tile" x="' + (tx * W) + '" y="' + (ty * H) + '"/>';
        frames += '<rect x="' + (tx * W) + '" y="' + (ty * H) + '" width="' + W + '" height="' + H + '" fill="none" stroke="#1F2933" stroke-width="1.5" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>';
      }
    }
    host.innerHTML = '<svg viewBox="0 0 ' + (W * tilesX) + ' ' + (H * tilesY) + '" role="img" aria-labelledby="pv-t" shape-rendering="crispEdges">' +
      '<title id="pv-t">Kuvion esikatselu toistettuna ' + tilesX + ' × ' + tilesY + ' kertaa. Tarkat tiedot ovat tekstinä kuvan alla.</title>' + defs + uses + frames + '</svg>';
  };
})();

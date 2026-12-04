/* Prototyyppi B – "Moduulit ja toistot" (P1 konsepti B)
   Kuvio kootaan valmiista motiiveista (tähti, vinoruutu, reunus, risti), joita sijoitetaan ja toistetaan.
   Yksityiskohdat muokataan Ruututaso-tilassa. Mitoitus on mukana luontilomakkeessa (C:n oivallus). */
/* Työkaluasetukset säilyvät, kun editori rakennetaan uudelleen (esim. paluu esikatselusta). Lisätty versiossa 1.1 testihavainnon perusteella. */
var saved = { mode: 'moduuli', module: 'tahti', color: null, nx: '1', ny: '1', gap: '1' };

KT.start({
  proto: 'B',
  version: '1.1',
  storeKey: 'knittee-p2-b',
  editor: {
    mount: function (tools, host, api) {
      var p = api.getPattern();
      var MODULES = [
        { id: 'tahti', name: 'Tähti', info: '9 × 9 ruutua', rows: ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..##.##..', '.##...##.', '.#.....#.'] },
        { id: 'vinoruutu', name: 'Vinoruutu', info: '7 × 7 ruutua', rows: ['...#...', '..###..', '.#####.', '#######', '.#####.', '..###..', '...#...'] },
        { id: 'reunus', name: 'Reunus', info: '1 rivi, koko leveys', full: true, rows: ['#########'] },
        { id: 'risti', name: 'Risti', info: '3 × 3 ruutua', rows: ['.#.', '###', '.#.'] }
      ];
      var mode = saved.mode;
      var mod = MODULES.filter(function (m) { return m.id === saved.module; })[0] || MODULES[0];
      var color = p.colors.indexOf(saved.color) >= 0 ? saved.color : (p.colors.filter(function (c) { return c !== p.bg; })[0] || p.colors[0]);

      function thumb(m) {
        var w = m.rows[0].length;
        return '<span class="thumb" aria-hidden="true" style="grid-template-columns:repeat(' + w + ',5px)">' +
          m.rows.join('').split('').map(function (ch) { return '<i' + (ch === '#' ? ' class="on"' : '') + '></i>'; }).join('') + '</span>';
      }
      tools.innerHTML =
        '<fieldset><legend>Tila</legend><div class="chips-row">' +
          '<label class="pick"><input type="radio" name="mode" value="moduuli"' + (mode === 'moduuli' ? ' checked' : '') + '><span class="lbl">Moduulit</span></label>' +
          '<label class="pick"><input type="radio" name="mode" value="ruutu"' + (mode === 'ruutu' ? ' checked' : '') + '><span class="lbl">Ruututaso</span></label>' +
        '</div></fieldset>' +
        '<div id="modpanel"' + (mode === 'moduuli' ? '' : ' hidden') + '>' +
          '<fieldset><legend>Motiivi</legend><div class="modgrid">' + MODULES.map(function (m) {
            return '<label class="pick modcard"><input type="radio" name="module" value="' + m.id + '"' + (m === mod ? ' checked' : '') + '><span class="lbl">' + thumb(m) +
              '<span><strong>' + m.name + '</strong><br><small>' + m.info + '</small></span></span></label>';
          }).join('') + '</div></fieldset>' +
          '<fieldset><legend>Toistot</legend><div class="row3">' +
            '<div class="field"><label for="nx">Vaakasuunnassa (kpl)</label><input id="nx" class="input" type="number" inputmode="numeric" min="1" max="10" value="' + saved.nx + '"></div>' +
            '<div class="field"><label for="ny">Pystysuunnassa (kpl)</label><input id="ny" class="input" type="number" inputmode="numeric" min="1" max="10" value="' + saved.ny + '"></div>' +
            '<div class="field"><label for="gap">Väli (ruutua)</label><input id="gap" class="input" type="number" inputmode="numeric" min="0" max="10" value="' + saved.gap + '"></div>' +
          '</div><p class="hint" id="rephint"></p></fieldset>' +
        '</div>' +
        '<fieldset><legend>Väri</legend>' + KT.paletteHTML(p, 'color', color) + '</fieldset>' +
        '<p class="hint" id="sumline"></p>';

      var nx = tools.querySelector('#nx'), ny = tools.querySelector('#ny'), gap = tools.querySelector('#gap');
      function num(el, min, max, def) { var v = parseInt(el.value, 10); return isNaN(v) ? def : Math.max(min, Math.min(max, v)); }
      function summary() {
        var c = KT.color(color).name.toLowerCase();
        tools.querySelector('#sumline').textContent = mode === 'moduuli'
          ? 'Napauta ruudukosta kohta, johon ' + (mod.full ? 'reunus sijoitetaan (rivi)' : 'motiivin keskikohta sijoitetaan') + '. Valittu: ' + mod.name.toLowerCase() + ', ' + c + ', toistot ' + (mod.full ? 1 : num(nx, 1, 10, 1)) + ' × ' + num(ny, 1, 10, 1) + '.'
          : 'Napauta ruutua tai liiku nuolinäppäimillä ja paina välilyöntiä. Valittu väri: ' + c + '.';
        tools.querySelector('#rephint').textContent = mod.full ? 'Reunus ulottuu koko leveydelle. Pystytoistot lisäävät uusia kaistoja annetun välin päähän.' : 'Motiivi toistetaan annetulla välillä vaaka- ja pystysuunnassa.';
        nx.disabled = !!mod.full;
      }
      summary();

      tools.addEventListener('change', function (e) {
        var n = e.target.name;
        if (n === 'mode') { mode = e.target.value; tools.querySelector('#modpanel').hidden = mode !== 'moduuli'; api.message('Tila: ' + (mode === 'moduuli' ? 'moduulit' : 'ruututaso') + '.'); }
        if (n === 'module') { mod = MODULES.filter(function (m) { return m.id === e.target.value; })[0]; }
        if (n === 'color') color = e.target.value;
        saved.mode = mode; saved.module = mod.id; saved.color = color;
        summary();
      });
      tools.addEventListener('input', function () { saved.nx = nx.value; saved.ny = ny.value; saved.gap = gap.value; summary(); });

      function place(r, c) {
        var pt = api.getPattern();
        var mh = mod.rows.length, mw = mod.full ? pt.cols : mod.rows[0].length;
        var tx = mod.full ? 1 : num(nx, 1, 10, 1), ty = num(ny, 1, 10, 1), g = num(gap, 0, 10, 1);
        var top = r - Math.floor(mh / 2), left = mod.full ? 0 : c - Math.floor(mw / 2);
        var list = [];
        for (var i = 0; i < ty; i++) for (var j = 0; j < tx; j++) for (var y = 0; y < mh; y++) for (var x = 0; x < mw; x++) {
          if (mod.full || mod.rows[y].charAt(x) === '#') list.push([top + i * (mh + g) + y, left + j * (mw + g) + x, color]);
        }
        var n = api.changeCells(list, 'moduuli');
        if (n) { grid.refresh(); api.message(mod.name + ' sijoitettu: ' + n + ' ruutua muuttui.'); }
        else api.message('Ruutuja ei muuttunut: motiivi jäi ruudukon ulkopuolelle tai ruuduissa oli jo valittu väri.');
      }

      var grid = KT.Grid(host, {
        getPattern: api.getPattern,
        onActivate: function (r, c, via) {
          if (mode === 'moduuli') { place(r, c); return; }
          if (api.changeCells([[r, c, color]], 'piirto')) grid.refresh();
          if (via === 'key') api.message('Rivi ' + (r + 1) + ', sarake ' + (c + 1) + ': ' + KT.color(color).name.toLowerCase() + '.');
        },
        onDrag: function (r, c) { if (mode === 'ruutu' && api.changeCells([[r, c, color]], 'piirto')) grid.refresh(); },
        onEnd: api.endStroke
      });
      return { refresh: grid.refresh, destroy: grid.destroy };
    }
  }
});

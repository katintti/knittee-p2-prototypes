/* Prototyyppi A – "Ruutu ruudulta" (P1 konsepti A)
   Iso ruudukko, työkalut ja paletti. Käyttäjä piirtää ruutuja suoraan: napautus, näppäimistö,
   hiirellä vetäminen sekä "Täytä alue". Mitoitus on mukana luontilomakkeessa (C:n oivallus). */
KT.start({
  proto: 'A',
  version: '1.0',
  storeKey: 'knittee-p2-a',
  editor: {
    mount: function (tools, host, api) {
      var p = api.getPattern();
      var tool = 'piirra';
      var color = p.colors.filter(function (c) { return c !== p.bg; })[0] || p.colors[0];

      tools.innerHTML =
        '<fieldset><legend>Työkalu</legend><div class="chips-row">' +
          '<label class="pick"><input type="radio" name="tool" value="piirra" checked><span class="lbl">Piirrä ruutuja</span></label>' +
          '<label class="pick"><input type="radio" name="tool" value="taytto"><span class="lbl">Täytä alue</span></label>' +
        '</div></fieldset>' +
        '<fieldset><legend>Väri</legend>' + KT.paletteHTML(p, 'color', color) + '</fieldset>' +
        '<p class="hint">Napauta ruutua tai liiku nuolinäppäimillä ja paina välilyöntiä. Hiirellä voit myös vetää. Täytä alue värjää kaikki yhtenäiset samanväriset ruudut.</p>';

      tools.addEventListener('change', function (e) {
        if (e.target.name === 'tool') { tool = e.target.value; api.message('Työkalu: ' + (tool === 'piirra' ? 'piirrä ruutuja' : 'täytä alue') + '.'); }
        if (e.target.name === 'color') { color = e.target.value; api.message('Väri: ' + KT.color(color).name.toLowerCase() + '.'); }
      });

      function flood(r, c) {
        var cells = api.getPattern().cells, from = cells[r][c];
        if (from === color) return [];
        var rows = cells.length, cols = cells[0].length, seen = {}, out = [], stack = [[r, c]];
        while (stack.length) {
          var x = stack.pop(), rr = x[0], cc = x[1], k = rr * cols + cc;
          if (rr < 0 || cc < 0 || rr >= rows || cc >= cols || seen[k] || cells[rr][cc] !== from) continue;
          seen[k] = 1; out.push([rr, cc, color]);
          stack.push([rr + 1, cc], [rr - 1, cc], [rr, cc + 1], [rr, cc - 1]);
        }
        return out;
      }

      var grid = KT.Grid(host, {
        getPattern: api.getPattern,
        onActivate: function (r, c, via) {
          var n;
          if (tool === 'taytto') {
            n = api.changeCells(flood(r, c), 'taytto');
            if (n) { grid.refresh(); api.message('Täytetty ' + n + ' ruutua: ' + KT.color(color).name.toLowerCase() + '.'); }
            else api.message('Ei muutosta: alue on jo valittua väriä.');
          } else {
            n = api.changeCells([[r, c, color]], 'piirto');
            if (n) grid.refresh();
            if (via === 'key') api.message('Rivi ' + (r + 1) + ', sarake ' + (c + 1) + ': ' + KT.color(color).name.toLowerCase() + '.');
          }
        },
        onDrag: function (r, c) { if (tool === 'piirra' && api.changeCells([[r, c, color]], 'piirto')) grid.refresh(); },
        onEnd: api.endStroke
      });
      return { refresh: grid.refresh, destroy: grid.destroy };
    }
  }
});

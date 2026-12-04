# Knittee P2 – prototyypit A ja B

Kirjoneulemallien suunnittelutyökalun (ruudukkoeditori) kaksi mobiilissa testattavaa prototyyppiä P1-konseptipaketin pohjalta:

| Prototyyppi | P1-konsepti | Kuvaus | Versiotunniste |
|---|---|---|---|
| `prototype-a/` | A "Ruutu ruudulta" | Iso ruudukko, paletti, piirto ja täyttö | `p2-A-v1.0` |
| `prototype-b/` | B "Moduulit ja toistot" | Valmiit motiivit, toistot ja ruututaso | `p2-B-v1.1` |

C-konseptin mitoitusvaihe (koko ja neulenäyte) on molemmissa luontilomakkeessa, koska P1:ssä päätettiin niin. Kuvamuunnos jätettiin tulevaisuuteen.

## Avaa
Avaa GitHub Pages -osoite puhelimella tai selaimessa. Ilman palvelinta voi avata myös tiedoston `index.html`.

## Testikäyttö
- `?reset=1` nollaa datan, `?tallennusvirhe=1` simuloi tallennusvirheen, `#/loki` näyttää testilokin.
- Data on vain selaimen localStoragessa. Mitään ei lähetetä minnekään, ja kaikki data on kuvitteellista.

## Rakenne
`shared/` sisältää yhteisen koodin (lista, luontilomake, esikatselu, tallennus, kumoa/uudelleen). `prototype-a/` ja `prototype-b/` eroavat vain editorin täyttötavassa, jotta vertailu on reilu.

## Versiot
| Tagi | Sisältö |
|---|---|
| `p2-testiversio-v1.0` | Testattu versio (A ja B) |
| `p2-iteroitu-v1.1` | Testien jälkeen tehdyt muutokset: B:n työkaluasetukset säilyvät paluussa esikatselusta (B 1.1) |

## Tekoälyn käyttö
Prototyypit on toteutettu Clauden (Anthropic) avulla, ja käyttö on kirjattu `ai-use-log.md`-tiedostoon kurssirepossa. Testidata on synteettistä.

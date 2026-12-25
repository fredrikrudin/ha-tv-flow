[← Alla kort](README.sv.md) · [English](map-card.md)

# Trafikkarta

`custom:trafikverket-map-card`

Kartan runt hemmet med allt integrationen hämtar: mätpunkter för trafikflöde färgade efter hastighet och med storlek efter flöde, väglagssträckor som färgade linjer, väderstationer med vägbanans temperatur och – med *Experimentella funktioner* påslaget – olyckor, hinder och vägarbeten. Den blå cirkeln är din radie.

![Trafikkarta](../images/cards/map-card.jpg)

*En riktig karta i Home Assistant (mörk kartstil, vägarbeten påslagna).*

## Exempel

```yaml
type: custom:trafikverket-map-card
title: Trafik runt hemmet
height: 450
```

## Inställningar

| Inställning | Standard | Beskrivning |
|---|---|---|
| `title` | – | Kortets rubrik |
| `height` | 450 | Kartans höjd i px |
| `show_flow` | true | Mätpunkter för trafikflöde |
| `show_road` | true | Väglagssträckor |
| `show_weather` | true | Väderstationer |
| `show_situations` | true | Händelser (kräver *Experimentella funktioner*) |
| `show_road_works` | inställningen | Vägarbeten på kartan – går före integrationens inställning |
| `event_markers` | inställningen | `symbols` eller `text` – går före inställningen |
| `dark_mode` | inställningen | `true`, `false` eller `auto` – går före *Kartstil* |
| `zoom_margin_km` | inställningen | Startvy = radie + marginal (km) |
| `legend` | true | Visa teckenförklaringen |
| `hidden` | – | Rader i teckenförklaringen som är dolda från början, t.ex. `[speed:fast, road:1]` |
| `tile_url` | OpenStreetMap | Egna kartbilder |
| `entry` | första platsen | Konfigurations-id om du har flera platser |

## Så läser du kartan

| Markering | Betydelse |
|---|---|
| Cirkel, grön → röd | Mätpunkt: medelhastighet ≥ 70, 50–70, 30–50, < 30 km/h; ju större, desto fler fordon |
| Linje, grön → blå | Väglag: normalt, besvärligt, mycket besvärligt, is- och snövägbana |
| Mörk etikett (−2,4°) | Väderstation: vägbanans temperatur |
| Symbol, röd / orange / brun | Olycka / hinder / vägarbete |

Klicka på en markering för en popup-ruta och **Detaljer** för [detaljfönstret](details-window.sv.md) (hastighetsgraf, körfält, datum för händelser). Knappen ⌖ zoomar tillbaka till ditt område.

## Teckenförklaring

Öppna **Teckenförklaring** nere till vänster. Klicka på en rad för att dölja eller visa den sortens punkter – valet sparas i webbläsaren. Siffrorna visar hur många punkter av varje sort som finns just nu.

![Trafikkarta med teckenförklaringen öppen](../images/cards/map-card-legend.sv.png)

Sidfoten visar vad som hämtats och när. Om Trafikverket avvisar en datamängd eller en hämtning misslyckas står det där vilken och varför.

> Den här skärmbilden är gjord med demodata och utan bakgrundskartan (OpenStreetMap); i Home Assistant ritas kartan under.

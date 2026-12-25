[← All cards](README.md) · [Svenska](map-card.sv.md)

# Traffic map card

`custom:trafikverket-map-card`

The map around your home with everything the integration fetches: traffic flow sites coloured by speed and sized by flow, road condition sections as coloured lines, road weather stations with the surface temperature, and – with *Experimental features* on – accidents, obstacles and road works. The blue circle is your radius.

![Traffic map card](../images/cards/map-card.jpg)

*A real map in Home Assistant (Swedish UI, dark map style, road works switched on).*

## Example

```yaml
type: custom:trafikverket-map-card
title: Traffic around home
height: 450
```

## Options

| Option | Default | Description |
|---|---|---|
| `title` | – | Card title |
| `height` | 450 | Map height in px |
| `show_flow` | true | Traffic flow sites |
| `show_road` | true | Road condition sections |
| `show_weather` | true | Road weather stations |
| `show_situations` | true | Events (needs *Experimental features*) |
| `show_road_works` | setting | Road works on the map – overrides the integration's setting |
| `event_markers` | setting | `symbols` or `text` – overrides the setting |
| `dark_mode` | setting | `true`, `false` or `auto` – overrides *Map style* |
| `zoom_margin_km` | setting | Start view = radius + margin (km) |
| `legend` | true | Show the legend |
| `hidden` | – | Legend rows hidden by default, e.g. `[speed:fast, road:1]` |
| `tile_url` | OpenStreetMap | Your own map tiles |
| `entry` | first location | Config entry id, if you have several locations |

## Reading the map

| Marker | Meaning |
|---|---|
| Circle, green → red | Traffic flow site: average speed ≥ 70, 50–70, 30–50, < 30 km/h; the bigger, the more vehicles |
| Line, green → blue | Road condition: normal, difficult, very difficult, ice and snow |
| Dark label (−2.4°) | Road weather station: surface temperature |
| Symbol, red / orange / brown | Accident / obstacle / road works |

Click a marker for a popup and **Details** for the [details window](details-window.md) (speed graph, lanes, event dates). The ⌖ button zooms back to your area.

## Legend

Open **Legend** in the bottom left corner. Click a row to hide or show that kind of point – the choice is remembered in the browser. The numbers show how many points of each kind there are right now.

![Map card with the legend open](../images/cards/map-card-legend.en.png)

The footer shows what was fetched and when. If Trafikverket rejects a data set or a fetch fails, a warning there says which and why.

> This screenshot is made with demo data and without the background map (OpenStreetMap); in Home Assistant the map is drawn underneath.

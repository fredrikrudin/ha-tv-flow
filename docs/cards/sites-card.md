[← All cards](README.md) · [Svenska](sites-card.sv.md)

# Traffic right now card

`custom:trafikverket-sites-card`

All measurement sites within the radius in a sortable table: road and place, speed, flow and distance.

![Traffic right now card](../images/cards/sites-card.en.png)

## Example

```yaml
type: custom:trafikverket-sites-card
title: Traffic right now
sort: distance
limit: 10
```

## Options

| Option | Default | Description |
|---|---|---|
| `title` | Traffic right now | Card title |
| `sort` | distance | `distance`, `name`, `speed` or `flow` |
| `order` | the column's | `asc` or `desc`; distance, name and speed start ascending, flow descending |
| `limit` | 10 | Rows before *Show all* (0 = all) |
| `entry` | first location | Config entry id, if you have several locations |

## Using it

- **Click a column heading** to sort by it, click again to reverse. ▲/▼ shows the current order, ↕ the other columns. The choice is remembered in the browser.
- **Name** – road and place (e.g. *E4 Upplands Väsby*) from OpenStreetMap, with the site id and direction below. Until a site has been looked up it shows *Site 1703*.
- **Speed** in the colour of its speed class; *queue* below 30 km/h.
- **Click a row** for the [details window](details-window.md).
- On narrow screens the flow column is hidden.

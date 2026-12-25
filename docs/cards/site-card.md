[← All cards](README.md) · [Svenska](site-card.sv.md)

# Measurement site card

`custom:trafikverket-site-card`

One traffic flow measurement site in detail: overall speed and flow, and speed and flow per direction and lane. Good for the road you take every day.

![Measurement site card](../images/cards/site-card.en.png)

## Example

```yaml
type: custom:trafikverket-site-card
site_id: 1703
title: My commute
```

## Options

| Option | Default | Description |
|---|---|---|
| `site_id` | nearest | The site to show; without it the nearest site |
| `title` | – | Card title |
| `queue_speed` | 30 | km/h – below this the site shows a queue warning |
| `entry` | first location | Config entry id, if you have several locations |

## Finding the site id

Click the site on the map: the popup shows *Site 1703*. In the [Traffic right now](sites-card.md) table the id is below the name. Sites at the same place are merged into one point (*1703 +3*) – `site_id` can be any of their ids, and the card then shows every lane of the location.

The ring shows the speed in the colour of its speed class. Click the header for the [details window](details-window.md) with the speed graph for the last 24 hours.

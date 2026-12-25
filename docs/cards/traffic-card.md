[← All cards](README.md) · [Svenska](traffic-card.sv.md)

# Traffic now card

`custom:trafikverket-traffic-card`

Current traffic at a glance: an overall status, average and lowest speed and total flow with a trend, how the sites are spread over the speed classes, a speed graph and the slowest sites.

![Traffic now card](../images/cards/traffic-card.en.png)

## Example

```yaml
type: custom:trafikverket-traffic-card
title: Traffic now
hours: 3
max_sites: 5
```

## Options

| Option | Default | Description |
|---|---|---|
| `title` | – | Card title |
| `max_sites` | 5 | Slowest sites listed (0 = no list) |
| `hours` | 3 | Length of the speed graph (0 = no graph) |
| `queue_speed` | 30 | km/h – a site below this counts as a queue |
| `slow_speed` | 50 | km/h – a site below this counts as dense traffic |
| `entry` | first location | Config entry id, if you have several locations |

## What it shows

- **Status** – *Free flow*, *Dense traffic* or *Queues*, with how many sites are affected.
- **Average speed, lowest speed and flow.** The arrow is the change over the last 30 minutes.
- **Distribution bar** – how many sites are in each speed class (≥ 70, 50–70, 30–50, < 30 km/h).
- **Speed graph** of the average speed from Home Assistant's history (needs the recorder).
- **Slowest right now** with road and place, direction, speed, flow and distance. Click a row for the [details window](details-window.md).

The status is a rough estimate: Trafikverket does not provide speed limits, so a site on a 50 km/h street can look *dense* at normal speed. Adjust `queue_speed` and `slow_speed` to your roads.

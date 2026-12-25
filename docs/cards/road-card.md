[← All cards](README.md) · [Svenska](road-card.sv.md)

# Road status card

`custom:trafikverket-road-card`

A short summary of the road conditions around you: Trafikverket's road condition, the values from the nearest road weather station and an **estimated** slipperiness risk, with the difficult road sections below.

![Road status card](../images/cards/road-card.en.png)

## Example

```yaml
type: custom:trafikverket-road-card
title: Road conditions now
max_roads: 3
```

## Options

| Option | Default | Description |
|---|---|---|
| `title` | – | Card title |
| `max_roads` | 3 | Difficult road sections listed (0 = none) |
| `entry` | first location | Config entry id, if you have several locations |

## What it shows

- **Headline** – the worst of Trafikverket's road condition and the estimate, with the number of difficult sections. The reasons for the estimate are listed below it: low grip, precipitation, surface below freezing, dew point above the surface temperature (risk of hoar frost) and so on.
- **Values** from the nearest station: surface temperature, air temperature and dew point, grip, precipitation and wind.
- **Chips** with Trafikverket's warnings and causes.
- **Difficult sections**, worst first, with distance. Click one for the [details window](details-window.md).

The estimate is a rule of thumb from the station's values, not a forecast. Road names, warnings and causes come from Trafikverket and stay in Swedish.

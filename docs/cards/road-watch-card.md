[← All cards](README.md) · [Svenska](road-watch-card.sv.md)

# Road watch card

`custom:trafikverket-road-watch-card`

Everything about **one road** within your radius – road condition, road weather, traffic and events – with **alerts** when something you choose happens.

![Road watch card with alerts](../images/cards/road-watch-card.en.png)

## Example

```yaml
type: custom:trafikverket-road-watch-card
road: E4
title: E4 Stockholm – Uppsala
alerts: [accident, queue, slippery]
```

Only show the card when something happens:

```yaml
type: custom:trafikverket-road-watch-card
road: "267"
alerts: [accident, obstacle, queue]
hide_when_clear: true
```

## Options

| Option | Default | Description |
|---|---|---|
| `road` | pick in the card | Road number: `E4`, `E18`, `267`, `Väg 83` … |
| `title` | – | Shown next to the road shield |
| `alerts` | `[accident, obstacle, queue, slippery]` | Conditions that raise an alert (see below) |
| `queue_speed` | 30 | km/h – alert `queue` |
| `slow_speed` | 50 | km/h – alert `slow` |
| `grip_below` | 0.3 | Grip – part of alert `slippery` |
| `hide_when_clear` | false | `true`: the card is hidden until an alert is raised |
| `show` | all | Sections and their order: `condition`, `weather`, `traffic`, `events` |
| `events` | 5 | Events before *Show all* (0 = all) |
| `road_works` | true | List road works among the events |
| `entry` | first location | Config entry id, if you have several locations |

## Rows

Each row starts with an icon; hover over (or long-press) an icon for its text.

| Row | Content |
|---|---|
| Header | Road shield (green for E roads, blue for other numbers), title and overall status: *Accident*, *Warning*, *Disturbance*, *No disruptions* |
| Alerts | One line per raised alert – click it for the details window |
| Road condition | Worst section with warnings, a bar of all sections (green → red) and normal / all sections |
| Road weather | Stations within 2 km of the road: lowest surface temperature, air temperature, grip, precipitation |
| Traffic | Sites on the road: average and lowest speed (click it), flow per hour, where there is a queue or slow traffic |
| Events | One line each, accidents first, with how long they last and distance |

## Alerts

| Alert | Raised by | Colour |
|---|---|---|
| `accident` | an accident on the road | red |
| `obstacle` | an obstacle | red |
| `queue` | a site below `queue_speed` | red |
| `slow` | a site below `slow_speed` | orange |
| `slippery` | very difficult road condition, ice and snow, or grip below `grip_below` | red |
| `difficult` | any road condition other than normal | orange |
| `roadworks` | road works | orange |
| `event` | any other event | orange |

A raised alert lists what triggered it (e.g. *Queue at Rotebro (24 km/h)*) and turns the card's frame red or orange. The card shows what is true right now – for a push notification on your phone you need an automation on an entity.

## Choosing a road

Without `road` the card lists the roads with data within the radius right now; click one. The choice is remembered in the browser, and the ⇄ button changes it.

![Road watch – pick a road](../images/cards/road-watch-card-pick.en.png)

Which points belong to the road: road condition sections and events by their road number, measurement sites by the road they were named with (OpenStreetMap or the nearest road section), weather stations by distance.

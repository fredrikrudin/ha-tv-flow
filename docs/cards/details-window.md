[← All cards](README.md) · [Svenska](details-window.sv.md)

# Details window

Not a card of its own: the window that opens when you click a point in any of the integration's cards (or **Details** in a map popup). Home Assistant's own dialog for a `geo_location` entity always shows the *distance* – this window shows what matters for each kind of point.

## Measurement site

Speed, lowest speed, flow and distance, the **speed over the last 24 hours** (average and lowest on coloured speed bands) and every lane with its site id.

![Details window for a measurement site](../images/cards/details-flow.en.png)

The integration keeps the speed of every site for 24 hours and stores it, so the graph survives restarts; it also uses the recorder history of the entity when there is one.

## Road works and other events

Status (*Ongoing – 9 days left*, *Starts in …*, *Ended*), start and end with date and time (or *until further notice*), type, road, place, temporary limit, impact and a link to Trafikverket.

![Details window for road works](../images/cards/details-event.en.png)

Road condition sections and weather stations show their details the same way. **Show entity** opens Home Assistant's own dialog when the entity exists (not with *Map points in Home Assistant: Hidden*). Close with ×, Esc or a click outside.

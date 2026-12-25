# ha-tv-flow – Trafikverket Trafikkarta for Home Assistant

🇬🇧 **English** · 🇸🇪 [Svenska](README.sv.md)

Custom integration for Home Assistant that fetches **traffic flow**, **road conditions** and **road weather** from the Swedish Transport Administration's (Trafikverket) open API and shows them on a map around your home (or any place in Sweden).

> **Note:** This is an independent hobby project. It is **not** affiliated with, endorsed by or sponsored by Trafikverket in any way. We just appreciate their open API! 💚

- 🚗 **Traffic flow** (TrafficFlow 1.5) – measurement sites coloured by average speed and sized by flow (vehicles/h), with details per lane and direction.
- 🛣️ **Road conditions** (RoadCondition 1.3) – road sections drawn as lines, coloured by condition, with warnings, cause and action.
- 🧪 **Experimental:** accidents, obstacles and road works as their own layer on the map.
- 🌡️ **Local weather** (WeatherObservation 2.1) – nearest road weather station as a `weather` entity and sensors (air and road surface temperature, wind, precipitation, visibility, grip).
- 📍 **Any radius** around your home or a searched place.
- 📉 **Limited data usage** – you choose the update interval, max number of objects, which data sets are fetched and that only the needed fields are requested. Everything is fetched in **one** request per interval.
- 🛒 **Install via Marketplace** (Home Assistant 2026.11+) or HACS.
- 📊 **Traffic widgets** – traffic status with trend and graph, and any measurement site per direction and lane.
- 🗂️ **Automatic dashboard** – choose order and content in the settings.
- 🧭 **Setup guide** in several steps: API key → search for a place or pick on a map → radius → data usage.
- 🌍 **English and Swedish** – the UI follows Home Assistant's language.

---

## 1. Get an API key (free)

1. Go to <https://api.trafikinfo.trafikverket.se/> and click **Logga in / Registrera** (log in / register).
2. Create an account and confirm your e-mail address.
3. Log in, go to **Mina nycklar** (my keys) and create a new key.
4. Copy the key – you paste it in step 1 of the setup guide.

## 2. Install the integration

### Option A – Marketplace (Home Assistant 2026.11 and later, recommended)

1. Go to **Settings → Marketplace**.
2. Select **Add from link** in the upper right corner.
3. Enter `fredrikrudin/ha-tv-flow` (or the full GitHub address) and select **Add**. If asked for a type, choose **Integration**.
4. Install **Trafikverket Trafikkarta** and restart Home Assistant (via the repair under **Settings → System → Repairs**).
5. Continue with the setup guide below.

The first time, Marketplace asks you to accept a risk notice and connect a GitHub account.

### Option A2 – HACS (Home Assistant older than 2026.11)

1. Open **HACS** → menu (⋮) → **Custom repositories**.
2. Add `https://github.com/fredrikrudin/ha-tv-flow` with type **Integration**.
3. Search for **Trafikverket Trafikkarta**, click **Download** and restart Home Assistant.

If you later upgrade to 2026.11, the installation moves to Marketplace automatically.

### Option B – manual

1. Download the latest release (or clone the repository).
2. Copy the folder `custom_components/trafikverket_map` to `<config>/custom_components/` so that you get
   `<config>/custom_components/trafikverket_map/manifest.json`.
3. **Restart Home Assistant.**

> **After installing or updating:** restart Home Assistant, then **reload the page** in the browser – or clear the cache – so it loads the new cards. Browser: <kbd>Ctrl</kbd>+<kbd>F5</kbd> (Windows/Linux) or <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd> (Mac). Companion app: *Settings → Companion app → Debugging → Reset frontend cache*, or close and reopen the app. Until then you may see old cards, missing features or *Custom element doesn't exist*.

## 3. Setup guide

**Settings → Devices & services → Add integration → "Trafikverket Trafikkarta"**

| Step | What you do |
|---|---|
| 1. API account | Paste the API key (checked right away) and optionally give a name. |
| 2. Location | Choose **Search for a town or address** or **Pick on a map**. |
| 2b. Search | Type e.g. *Järvsö* or *Storgatan 1, Sundsvall*. With several matches you pick the right one from a list. The search uses OpenStreetMap (Nominatim) and only runs in the guide. |
| 3. Position and radius | Fine-tune the marker, drag the circle or type the radius in km. |
| 4. Data usage | Update interval, which data sets to fetch, weather radius, max objects, max age of measurements and "only fetch the fields that are used". |

Everything can be changed later via **Configure** on the integration (change place, move on the map or change data usage). You can add several locations, e.g. home and a holiday house.

### Recommended settings

| Setting | Default | Comment |
|---|---|---|
| Radius | 10 km | Traffic flow sites are mainly on major roads and in larger cities. |
| Update interval | 5 min | Trafikverket updates traffic flow about every minute and weather every 10 minutes. |
| Weather radius | 30 km | The nearest station is used as local weather. |
| Max objects per query | 300 | Upper limit per data set and fetch. |
| Max age | 60 min | Hides sites that have stopped reporting. |
| Only needed fields | on | Greatly reduces the response size. |

The diagnostic sensor **Downloaded data** shows how much has been downloaded since start, and **Last response size** how large each request is – useful for fine-tuning.

## 4. Add the map to a dashboard

> **All cards with screenshots and explanations: [docs/cards](docs/cards/README.md)** – [Traffic map](docs/cards/map-card.md) · [Road watch](docs/cards/road-watch-card.md) · [Traffic now](docs/cards/traffic-card.md) · [Traffic right now](docs/cards/sites-card.md) · [Measurement site](docs/cards/site-card.md) · [Road status](docs/cards/road-card.md) · [Details window](docs/cards/details-window.md)

The integration ships its own map card, registered automatically (no resource needs to be added).

```yaml
type: custom:trafikverket-map-card
title: Traffic around home
height: 450
```

| Option | Default | Description |
|---|---|---|
| `title` | – | Heading |
| `height` | `450` | Height in pixels |
| `entry` | – | `config_entry_id` if you have several locations and want to show a specific one |
| `show_flow` / `show_road` / `show_weather` / `show_situations` | `true` | Include the layer at all |
| `show_road_works` | setting | Show road works (experimental events). Leave out to follow the *Show road works on the map* setting. |
| `event_markers` | setting | `symbols` or `text` for event markers. Leave out to follow the *Event markers* setting. |
| `legend` | `true` | Show the legend |
| `hidden` | – | Categories hidden from the start, e.g. `[speed:fast, road:1]` (see below) |
| `dark_mode` | – | `true`, `false` or `auto`. Leave out to follow the **Map style** setting under Configure → Dashboard and map. |
| `zoom_margin_km` | setting | Margin in km outside the radius in the start view. Leave out to follow the *Margin around the area at start* setting. |
| `tile_url` | OpenStreetMap | Your own tile server |

The map opens on the **chosen radius**. To see more of the surroundings, set a margin under **Configure → Dashboard and map → Margin around the area at start** (e.g. 10 km). The ⌖ button below +/– (or a click on the home marker) returns to the same view, and the map zooms again automatically when you change place or radius.

The map library Leaflet is included in the integration (served by Home Assistant). Only the map tiles come from OpenStreetMap, so the browser needs internet access for the background map.

### Traffic now – current traffic at a glance

📖 [Card page with screenshots](docs/cards/traffic-card.md)

`custom:trafikverket-traffic-card` summarises the current traffic within the radius:

- **Status** in colour: *Free flow*, *Dense traffic* or *Queues*, with how many sites are affected.
- **Average speed, lowest speed and total flow**, with a trend arrow compared with 30 minutes ago (from the recorder history).
- A **bar** showing how the sites are spread over the speed classes (same colours as the map).
- A **speed graph** for the last hours.
- The **slowest sites** with direction, speed, flow and distance. Click a row for details.

```yaml
type: custom:trafikverket-traffic-card
title: Traffic now
max_sites: 5        # slowest sites listed (0 = no list)
hours: 3            # length of the speed graph (0 = no graph)
queue_speed: 30     # km/h – a site below this counts as a queue
slow_speed: 50      # km/h – a site below this counts as dense traffic
# entry: <config_entry_id>
```

The status is a rough estimate: Trafikverket does not provide speed limits, so a site on a 50 km/h street can look like dense traffic at normal speed. Adjust `queue_speed` and `slow_speed` to your roads. The graph and trend need the recorder (on by default).

### Road watch – one road: condition, weather, traffic, accidents and alerts

📖 [Card page with screenshots](docs/cards/road-watch-card.md)

```yaml
type: custom:trafikverket-road-watch-card
road: E4                          # E4, E18, 267, "Väg 83" … – omit to pick a road in the card
title: E4 Stockholm – Uppsala     # optional
alerts: [accident, obstacle, queue, slippery]   # default
slow_speed: 50                    # km/h, alert "slow"
queue_speed: 30                   # km/h, alert "queue"
grip_below: 0.3                   # alert "slippery"
hide_when_clear: false            # true: hidden until an alert is raised
show: [condition, weather, traffic, events]     # optional, order kept
events: 5                         # events before "Show all" (0 = all)
road_works: true                  # list road works among the events
```

Everything about one road within the radius: an overall status (*Accident*, *Warning*, *Disturbance*, *No disruptions*), the **road condition** along the road (worst section, warnings, share of normal sections), **road weather** from stations within 2 km of the road (surface and air temperature, grip, precipitation), **traffic** from the measurement sites on the road (average and lowest speed, flow, queues) and the **events** on it, accidents first. Without `road`, the card shows the roads that have data right now to pick from (remembered in the browser).

**Alerts** – when a chosen condition is met, a banner at the top lists what triggered it (e.g. *Queue at Rotebro (24 km/h)*, *Accident: … – northbound at Rotebro*) and the card's frame turns red (`accident`, `obstacle`, `queue`, `slippery`) or orange (the others). Conditions: `accident`, `obstacle`, `queue`, `slow`, `slippery` (very difficult road condition, ice/snow or low grip), `difficult` (any road condition other than normal), `roadworks`, `event` (any event). With `hide_when_clear: true` the card only appears when something happens.

Which points belong to the road: road condition sections and events by their road number, measurement sites by the road they were named with (see *Map points* above), weather stations by distance. Rows open the details window. Labels are MDI icons; hover (or long-press) for the text.

### Traffic right now – all sites in a sortable table

📖 [Card page with screenshots](docs/cards/sites-card.md)

```yaml
type: custom:trafikverket-sites-card
sort: distance      # distance (default) | name | speed | flow
order: asc          # optional: asc | desc
limit: 10           # rows before "Show all" (0 = all)
```

Every measurement site within the radius with road and place (e.g. *E4 Upplands Väsby*), speed, flow and distance. **Click a column heading** to sort by it, click again to reverse – the arrow shows the current order, and the choice is remembered in the browser. Click a row for the details window. On narrow screens the flow column is hidden.

### Measurement site – one site in detail

📖 [Card page with screenshots](docs/cards/site-card.md)

`custom:trafikverket-site-card` shows one traffic flow site, for example on your commute: overall speed and flow, and speed and flow **per direction and lane**, with a queue warning below `queue_speed`.

```yaml
type: custom:trafikverket-site-card
site_id: 1234       # leave out for the nearest site
title: My commute
# queue_speed: 30
```

Measurement sites are named by **road and place**, e.g. *E4 Upplands Väsby* (Trafikverket's flow data has no road or place, only a position). The integration looks up each site once with OpenStreetMap (Nominatim, at most one request per second) and keeps the result for good; until then, and where OpenStreetMap has no road number, the road number of the nearest road condition section is used. Turn it off under **Configure → Dashboard and map → Name measurement sites by road and place**; sites are then shown by id.

The site id is shown in the map popup (*Site 1234*). Trafikverket often has one site id per direction or lane at the same place; sites within 100 m of each other are shown as one point (e.g. *Site 1234 +3*) with all their lanes, and `site_id` can be any of them.

Both cards are also in the **Traffic now** section of the automatic dashboard (second in the default order). If you have saved your own order, add it under *Position 1–8*.

### Road status – short summary

📖 [Card page with screenshots](docs/cards/road-card.md)

`custom:trafikverket-road-card` shows the most important facts about the road conditions in one place:

- **Status** in colour: normal, risk of slippery roads, very difficult or ice/snow. The status is the worst of Trafikverket's road condition within the radius and an estimate from the nearest weather station.
- **Why:** for example *Road surface below 0 °C*, *Dew point above road surface temperature – risk of frost*, *Snowfall* or *Poor grip*.
- **Readings:** road surface temperature, air temperature with dew point, grip (good/moderate/poor), precipitation and wind with gusts.
- **Warnings and causes** from Trafikverket, and the most difficult sections closest to you.

```yaml
type: custom:trafikverket-road-card
title: Road conditions now
max_roads: 3        # number of difficult sections in the list (0 = no list)
# entry: <config_entry_id>   # with several locations
```

Click the status row or a section to open the details. The estimate is a help and does not replace Trafikverket's assessment or your own attention. The grip classes are approximate: good ≥ 0.5, moderate 0.35–0.5, poor 0.25–0.35, very slippery < 0.25.

The card is also available as the **Road status** section of the automatic dashboard, first in the default order.

### Experimental features

**Configure → Experimental features** holds features that are still being tested. They are off by default and may change or be removed in later versions.

| Feature | What it does |
|---|---|
| **Events on the map** | Fetches Trafikverket's traffic events (Situation 1.6) within the radius and shows them as the *Events* layer of the map card: 🔴 **accidents**, 🟠 **obstacles** and 🟤 **road works**. Click a marker for heading, description, place and times. Sections are drawn as dashed lines. The sensors `sensor.tv_flow_accidents`, `_incidents` and `_road_works` are created when the feature is on. |
| **Show road works on the map** | On by default. Turn off to only show accidents and obstacles (road works also disappear from the legend). |
| **Event markers** | *Symbols* (default): coloured circle with an icon – 🚗 accident, 🛑 obstacle, 👷 road works. *Text*: coloured label with the type written out, e.g. "Accident", in the UI language. |

The layer can be hidden in the legend or with `show_situations: false` on the card. If Trafikverket rejects the query, only the events are disabled and everything else keeps working (see Troubleshooting).

### Choose what the legend shows

Click a row in the **legend** to hide or show that category on the map. Hidden rows turn grey, and **Show all** resets. The number on the right is how many objects each row has. The *Legend* heading collapses or expands the box.

The choice is saved in the browser per card and location, so the map looks the same next time. For a different starting point for all users, set `hidden:` on the card with any of these keys:

| Key | Category |
|---|---|
| `speed:fast`, `speed:medium`, `speed:slow`, `speed:crawl`, `speed:unknown` | Sites ≥ 70, 50–70, 30–50, < 30 km/h, unknown |
| `road:1`, `road:2`, `road:3`, `road:4` | Road condition normal, difficult, very difficult, ice/snow |
| `event:Olycka`, `event:Hinder`, `event:Vägarbete` | Events: accident, obstacle, road works (experimental; Trafikverket's own type names) |
| `weather` | Weather stations |

Example – only show queues and difficult road conditions from the start:

```yaml
type: custom:trafikverket-map-card
hidden: [speed:fast, speed:medium, road:1]
```

### Colours

- **Sites:** green ≥ 70 km/h, yellow-green 50–70, orange 30–50, red < 30, grey = unknown. Larger circle = more traffic.
- **Road conditions:** green normal, yellow difficult (risk of), red very difficult, blue ice and snow.
- **Events** (experimental): red accident, orange obstacle, brown road works.

### Map points in Home Assistant's own map

The integration can also create `geo_location` entities for its points, which Home Assistant shows on its own map (the *Map* panel and the built-in map card). Choose how under **Configure → Dashboard and map → Map points in Home Assistant**:

| Mode | Result |
|---|---|
| **Icons** (default) | Each point is shown as a small coloured symbol without a name: speed class for sites, road condition for sections, a weather symbol for stations and the event type for events. |
| **Names** | Home Assistant's default look – a circle with the start of the name (e.g. *Väg 893 Bete*). |
| **Hidden** | No `geo_location` entities are created and existing ones are removed. Nothing shows up on Home Assistant's map. |

Home Assistant's own dialog for a `geo_location` entity always shows the **distance** as its state and history – that is how Home Assistant defines these entities. Speed, flow and event dates are under *Attributes* there. In the integration's cards, clicking a point instead opens the integration's **details window**: a speed graph for the last 24 hours and lanes for measurement sites, and status, start and end (or *until further notice*) for road works and other events. The map card's popups have a *Details* link to it.

The integration's own cards work in all three modes – they get the points directly from the integration and do not depend on the entities. In *Hidden* mode, clicking a point in the cards shows the popup but opens no entity dialog.

With *Icons* or *Names*, the points can be shown on Home Assistant's built-in map card:

```yaml
type: map
geo_location_sources:
  - trafikverket_flow
  - trafikverket_road
  - trafikverket_weather
  - trafikverket_situation   # experimental events
entities:
  - zone.home
```

## 5. Ready-made dashboard

### Automatic dashboard (recommended)

The integration can build the whole dashboard for you. You choose order and content in the settings, so you never have to edit YAML.

1. **Settings → Dashboards → Add dashboard → New dashboard from scratch**, name it e.g. *Traffic*.
2. Open it and select **✏️ Edit → ⋮ → Raw configuration editor**.
3. Replace everything with:

   ```yaml
   strategy:
     type: custom:tv-flow
     title: Traffic
   ```

4. Click **Save**.

**Change order and content:** **Settings → Devices & services → Trafikverket Trafikkarta → Configure → Dashboard and map**. Choose what to show in *Position 1–8*, or *Hidden* to hide a section. There you also set the **map style** (standard OpenStreetMap, dark or follow the theme), the **margin around the area at start** and the map height.

After saving, an open dashboard shows **"Dashboard updated – Refresh"** after a few seconds; click *Refresh* (or reload the page) to rebuild it. Map style and margin are applied right away; order, sections and map height need the refresh. The sections are shown in exactly the chosen order, even if that leaves a gap next to the two-column map or history on wide screens.

Available sections:

| Section | Content |
|---|---|
| Road status | Short summary: status, why, road surface, grip, precipitation, wind, warnings |
| Traffic now | Traffic status, speed and flow with trend, speed classes, speed graph, slowest sites and the nearest site |
| Roadside weather | Weather card and tiles for air, road surface, wind, humidity, precipitation, visibility and grip |
| Road conditions | Worst road condition, number of difficult sections and a list with warnings and actions |
| Traffic map | The map with sites, road conditions and weather stations (two columns wide) |
| Current situation | Warning for difficult road conditions, speed, flow and the slowest sites |
| History | Speed and temperatures over the last 24 hours, traffic flow over the last week |
| Data usage | Downloaded data and current settings |

The default order is Road status → Traffic now → Roadside weather → Road conditions → Traffic map → Current situation → History → Data usage. Sections whose data is turned off, e.g. weather, are skipped automatically.

With several locations, add `entry: <config_entry_id>` under `strategy:`. The value is the `config_entry_id` attribute of `sensor.tv_flow_flow_sites` (or `_2` etc.).

To change individual cards, choose **⋮ → Take control** in edit mode. The dashboard is then turned into normal YAML that you edit yourself, but it no longer follows the settings.

### Static dashboard

[`dashboards/tv-flow-dashboard.yaml`](dashboards/tv-flow-dashboard.yaml) contains the same dashboard as plain YAML in English, for those who want to edit everything themselves. A Swedish version is [`dashboards/tv-flow-dashboard.sv.yaml`](dashboards/tv-flow-dashboard.sv.yaml).

## 6. Entities

Sensors and the weather entity get fixed ids regardless of language. Further locations get `_2`, `_3` etc. The names of the `geo_location` entities follow Home Assistant's language. The `geo_location` entities only exist when *Map points in Home Assistant* is *Icons* or *Names* (see above).

| Entity | Description |
|---|---|
| `sensor.tv_flow_flow_sites` | Number of sites within the radius (also has home position and radius as attributes) |
| `sensor.tv_flow_total_flow` | Total vehicles/h |
| `sensor.tv_flow_average_speed` | Flow-weighted average speed |
| `sensor.tv_flow_lowest_speed` | Lowest average speed of the sites (queue indicator). The attribute `slowest_sites` lists the six slowest locations (site id, label, speed, flow, distance). |
| `sensor.tv_flow_road_condition` | Worst road condition within the radius. Enum sensor: the state is `normal`, `difficult`, `very_difficult`, `ice_snow` or `no_data` and is shown translated. The attribute `state_text` holds the ready-made text in Home Assistant's language. |
| `sensor.tv_flow_road_condition_count` | Number of sections with difficult road conditions. The attribute `difficult_roads` lists up to six, worst first (road, condition, warning, measure, place, distance). |
| `weather.tv_flow` | Local weather from the nearest road weather station. Trafikverket measures the type of precipitation but not cloud cover, so the condition without precipitation is an estimate (fog when visibility < 1 km, otherwise partly cloudy/cloudy). |
| `sensor.tv_flow_air_temperature`, `_surface_temperature`, `_humidity`, `_wind_speed`, `_wind_direction`, `_precipitation`, `_precipitation_30min`, `_visibility`, `_grip` | Weather from the nearest station. `_precipitation` is an enum sensor: `no`, `rain`, `freezing_rain`, `snow`, `sleet` or `yes`. |
| `sensor.tv_flow_data_usage`, `sensor.tv_flow_response_size` | Diagnostics: downloaded data |
| `geo_location.traffic_flow_<id>` | One per site (state = distance in km). In Swedish: `geo_location.trafikflode_<id>`. |
| `geo_location.road_condition_*` | One per road condition section (Swedish: `vaglag_*`) |
| `geo_location.weather_station_*` | One per weather station (Swedish: `vaderstation_*`) |
| `geo_location.*` (events) | One per event when *Events on the map* is switched on, e.g. `geo_location.road_works_vag_893_bete_0` |

Example automation – warn for ice:

```yaml
trigger:
  - platform: state
    entity_id: sensor.tv_flow_road_condition
    to: ice_snow
action:
  - service: notify.mobile_app_phone
    data:
      message: "Ice and snow on the roads near home."
```

## Language

The UI is available in **English and Swedish** and follows Home Assistant's language: Swedish if Home Assistant is set to Swedish, otherwise English. This covers the setup guide, the settings, sensor names and states, the card texts and the automatic dashboard. After changing language, reload the page in the browser.

Text that comes straight from Trafikverket – road names, warnings, causes and event descriptions – is always Swedish, as that is how it is delivered.

> **Since v1.5.0** `sensor.tv_flow_road_condition` and `sensor.tv_flow_precipitation` are enum sensors. If you have automations or conditions comparing with the old Swedish text, e.g. `to: "Is- och snövägbana"`, change them to the key, here `to: ice_snow` (see the table above).

## Troubleshooting

- **Old cards, missing features or *Custom element doesn't exist* after an update** – restart Home Assistant, then reload the page with <kbd>Ctrl</kbd>+<kbd>F5</kbd> / <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd> or clear the browser cache. In the companion app: *Settings → Companion app → Debugging → Reset frontend cache*. If the cards are still missing, look for `trafikverket_map` under *Settings → System → Logs*.
- **"Invalid API key"** – check that the whole key is pasted. If the key stops working later, Home Assistant asks for a new one automatically.
- **No sites** – there are no traffic flow detectors within the radius. Increase the radius or pick a place near a major road.
- **No weather / empty values** – open `sensor.tv_flow_data_usage` → attributes. `errors` shows any errors per data set from Trafikverket and `raw_counts` how many records came back. An error in one data set does not stop the others.
- **Diagnostics for bug reports** – *Settings → Devices & services → Trafikverket Trafikkarta → ⋮ → Download diagnostics*. The file shows settings, errors per data set and counts; the API key and the position are removed.
- **"Invalid query attribute …"** – if Trafikverket does not accept a field, that data set is fetched without a field list automatically. If that fails too, the data set is paused for an hour (then tried again) and everything else keeps working. See the attributes `rejected_fields`, `fetched_without_field_list`, `disabled_data_sets` and `schema_overrides` on `sensor.tv_flow_data_usage`, and please report it as an issue.
- **API errors about fields** – turn off "Only fetch the fields that are used".
- Debug log:

  ```yaml
  logger:
    logs:
      custom_components.trafikverket_map: debug
  ```

## Development

`custom_components/trafikverket_map/parser.py` has no Home Assistant dependencies and is tested with

```bash
python3 tests/test_parser.py
python3 tests/test_api_retry.py
python3 tests/test_dashboard_notify.py
python3 tests/test_mapdata.py
```

The cards get the map points over the websocket command `trafikverket_map/map_data` (optional `entry_id`). It returns `{entry_id, fetched_at, items}`, where each item looks like a Home Assistant state (`entity_id`, `state` = distance in km, `attributes` with `latitude`, `longitude`, `tv_type` and the point's data). `entity_id` is the real `geo_location` id when the entity exists, otherwise `trafikverket_map.<key>`. `trafikverket_map/point_history` (`key`, optional `entry_id`) returns the speed history of a flow point that the integration keeps in memory for 24 hours.

The API schemas (XSD) the integration is built on are in `docs/schemas/`.

Screenshots of the cards: `python3 tools/screenshots/shoot.py` (needs `playwright` and `pillow`) renders them from demo data into `docs/images/cards`.

## Changelog

All changes per version are in [CHANGELOG.md](CHANGELOG.md) (Swedish: [CHANGELOG.sv.md](CHANGELOG.sv.md)).

## License

[CC BY-NC 4.0](LICENSE) – free to use, share and adapt for non-commercial purposes with attribution.
Data comes from Trafikverket's open API and is used under Trafikverket's terms. Map data © OpenStreetMap contributors. Includes [Leaflet](https://leafletjs.com) 1.9.4 (BSD 2-Clause, see `www/leaflet/LICENSE`).

This project is not affiliated with, endorsed by or sponsored by Trafikverket. The name Trafikverket is used only to describe the source of the data.

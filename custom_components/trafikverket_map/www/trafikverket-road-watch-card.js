/*
 * Trafikverket Trafikkarta – "Road watch" card: everything about one road within the radius
 *
 *   type: custom:trafikverket-road-watch-card
 *   road: E4                    # road number: E4, E18, 267, "Väg 83" … (omit to pick in the card)
 *   title: E4 mot Stockholm     # optional
 *   show: [condition, weather, traffic, events]   # optional, order kept
 *   events: 5                   # events listed before "Show all" (0 = all)
 *   road_works: true            # include road works among the events (default true)
 *   alerts: [accident, obstacle, queue, slippery]   # conditions that raise a warning (see below)
 *   slow_speed: 50              # km/h below which traffic counts as slow   (alert "slow")
 *   queue_speed: 30             # km/h below which traffic counts as a queue (alert "queue")
 *   grip_below: 0.3             # grip below which the road counts as slippery (alert "slippery")
 *   hide_when_clear: false      # true: the card is hidden until an alert is raised
 *   entry: <config_entry_id>    # optional, if you have several locations
 *
 * Alerts (any combination): accident, obstacle, queue, slow, slippery (very difficult
 * road condition, ice/snow or low grip), difficult (any road condition other than
 * normal), roadworks, event (any event). A raised alert shows as a banner at the top
 * of the card with what triggered it; the card's frame turns red or orange.
 *
 * Shows an overall status (accident / warning / disturbance / clear), the road
 * condition along the road (worst section, warnings), road weather from stations
 * close to the road (surface temperature, grip, precipitation), traffic from the
 * measurement sites on the road (speed, queues, flow) and the events on it
 * (accidents first). Click a row for the details window.
 *
 * Which points belong to the road: road condition sections and events by their
 * road number, measurement sites by the road they were named with (OpenStreetMap
 * or nearest road section), weather stations by distance (≤ 2 km) to the road's sections.
 *
 * The UI follows Home Assistant's language: Swedish for "sv", English otherwise.
 */

(() => {
  const I18N = {
    sv: {
      locale: "sv-SE",
      card_name: "Trafikverket Vägbevakning",
      card_desc: "Väglag, vägväder, trafik och olyckor längs en väg du väljer.",
      not_found: "Hittar ingen Trafikverket Trafikkarta-integration.",
      pick: "Välj väg att bevaka",
      pick_hint: "Vägar inom radien just nu:",
      no_roads: "Inga vägar med data inom radien just nu.",
      change: "Byt väg",
      nothing: (road) => `Ingen data för ${road} inom radien just nu.`,
      status: {
        accident: "Olycka", warning: "Varning", disturbance: "Störning", clear: "Inga störningar", unknown: "Ingen data",
      },
      sec: { condition: "Väglag", weather: "Vägväder", traffic: "Trafik", events: "Händelser" },
      sections_normal: (ok, n) => `${ok} av ${n} sträckor normalt`,
      surface: "Vägbana", air: "Luft", grip: "Friktion", precip: "Nederbörd", none_precip: "Ingen",
      stations: (n) => `${n} ${n === 1 ? "station" : "stationer"} vid vägen`,
      avg: "Medel", lowest: "Lägst", flow: "Flöde", veh_h: "fordon/h",
      sites: (n) => `${n} ${n === 1 ? "mätpunkt" : "mätpunkter"}`,
      queue_at: (names) => `Kö vid ${names}`, slow_at: (names) => `Långsamt vid ${names}`,
      no_events: "Inga olyckor, hinder eller vägarbeten.",
      show_all: (n) => `Visa alla (${n})`, show_less: "Visa färre",
      until: (d) => `till ${d}`, since: (d) => `sedan ${d}`, further: "tills vidare",
      no_data: "Ingen data", km: "km",
      alert_title: (n) => (n === 1 ? "Varning" : `${n} varningar`),
      alert: {
        accident: (e) => `Olycka${e}`, obstacle: (e) => `Hinder${e}`, roadworks: (e) => `Vägarbete${e}`, event: (e) => `Händelse${e}`,
        queue: (place, v) => `Kö vid ${place} (${v} km/h)`, slow: (place, v) => `Långsam trafik vid ${place} (${v} km/h)`,
        slippery: (what) => `Halt väglag: ${what}`, grip: (station, g) => `Låg friktion vid ${station} (${g})`,
        difficult: (what) => `Väglag: ${what}`,
      },
      types: { Olycka: "Olycka", Hinder: "Hinder", Vägarbete: "Vägarbete", Restriktion: "Restriktion",
               Trafikmeddelande: "Trafikmeddelande", Färjor: "Färja", Viktig: "Viktig trafikinformation" },
    },
    en: {
      locale: "en-GB",
      card_name: "Trafikverket Road watch",
      card_desc: "Road condition, road weather, traffic and accidents along a road of your choice.",
      not_found: "No Trafikverket Trafikkarta integration found.",
      pick: "Choose a road to watch",
      pick_hint: "Roads within the radius right now:",
      no_roads: "No roads with data within the radius right now.",
      change: "Change road",
      nothing: (road) => `No data for ${road} within the radius right now.`,
      status: {
        accident: "Accident", warning: "Warning", disturbance: "Disturbance", clear: "No disruptions", unknown: "No data",
      },
      sec: { condition: "Road condition", weather: "Road weather", traffic: "Traffic", events: "Events" },
      sections_normal: (ok, n) => `${ok} of ${n} sections normal`,
      surface: "Surface", air: "Air", grip: "Grip", precip: "Precipitation", none_precip: "None",
      stations: (n) => `${n} ${n === 1 ? "station" : "stations"} by the road`,
      avg: "Average", lowest: "Lowest", flow: "Flow", veh_h: "veh/h",
      sites: (n) => `${n} ${n === 1 ? "site" : "sites"}`,
      queue_at: (names) => `Queue at ${names}`, slow_at: (names) => `Slow at ${names}`,
      no_events: "No accidents, obstacles or road works.",
      show_all: (n) => `Show all (${n})`, show_less: "Show fewer",
      until: (d) => `until ${d}`, since: (d) => `since ${d}`, further: "until further notice",
      no_data: "No data", km: "km",
      alert_title: (n) => (n === 1 ? "Warning" : `${n} warnings`),
      alert: {
        accident: (e) => `Accident${e}`, obstacle: (e) => `Obstacle${e}`, roadworks: (e) => `Road works${e}`, event: (e) => `Event${e}`,
        queue: (place, v) => `Queue at ${place} (${v} km/h)`, slow: (place, v) => `Slow traffic at ${place} (${v} km/h)`,
        slippery: (what) => `Slippery road: ${what}`, grip: (station, g) => `Low grip at ${station} (${g})`,
        difficult: (what) => `Road condition: ${what}`,
      },
      types: { Olycka: "Accident", Hinder: "Obstacle", Vägarbete: "Road works", Restriktion: "Restriction",
               Trafikmeddelande: "Traffic message", Färjor: "Ferry", Viktig: "Important traffic information" },
    },
  };
  const SECTIONS = ["condition", "weather", "traffic", "events"];
  const CONDITION = {
    1: { color: "#43a047", sv: "Normalt", en: "Normal" },
    2: { color: "#fbc02d", sv: "Besvärligt (risk för)", en: "Difficult (risk of)" },
    3: { color: "#ef6c00", sv: "Mycket besvärligt", en: "Very difficult" },
    4: { color: "#e53935", sv: "Is- och snövägbana", en: "Ice and snow" },
  };
  // Events: most serious first.
  const EVENT_RANK = { Olycka: 0, Hinder: 1, Restriktion: 2, Viktig: 2, Trafikmeddelande: 3, Färjor: 4, Vägarbete: 5 };
  const EVENT_COLOR = { Olycka: "#e53935", Hinder: "#fb8c00", Vägarbete: "#8d6e63" };
  const STATUS_COLOR = { accident: "#e53935", warning: "#ef6c00", disturbance: "#f9a825", clear: "#43a047", unknown: "#9e9e9e" };
  const WEATHER_MATCH_KM = 2;
  const COND_ICON = { 1: "mdi:road-variant", 2: "mdi:car-traction-control", 3: "mdi:alert", 4: "mdi:snowflake-alert" };
  const EVENT_ICON = { Olycka: "mdi:car-emergency", Hinder: "mdi:alert-octagon", Vägarbete: "mdi:account-hard-hat",
                       Restriktion: "mdi:sign-caution", Färjor: "mdi:ferry", Viktig: "mdi:alert-circle", Trafikmeddelande: "mdi:message-alert" };
  const ALERT_ICON = { accident: "mdi:car-emergency", obstacle: "mdi:alert-octagon", queue: "mdi:car-brake-alert",
                       slow: "mdi:speedometer-slow", slippery: "mdi:snowflake-alert", difficult: "mdi:road-variant",
                       roadworks: "mdi:account-hard-hat", event: "mdi:information-outline" };
  const STATUS_ICON = { accident: "mdi:car-emergency", warning: "mdi:alert", disturbance: "mdi:alert-circle-outline",
                        clear: "mdi:check-circle", unknown: "mdi:help-circle-outline" };

  /** An MDI icon (Home Assistant's ha-icon); the label becomes its tooltip and accessible name. */
  const icon = (name, label, color, size) =>
    `<ha-icon icon="${name}"${label ? ` title="${esc(label)}" aria-label="${esc(label)}"` : ' aria-hidden="true"'}` +
    ` style="${color ? `color:${color};` : ""}${size ? `--mdc-icon-size:${size}px;` : ""}"></ha-icon>`;
  /** Icon + value, label as tooltip. */
  const chip = (name, label, value, color, small, html) =>
    `<span class="kv" title="${esc(label)}">${icon(name, label, "", 18)}<b${color ? ` style="color:${color}"` : ""}${small ? ' class="s"' : ""}>${html ? value : esc(value)}</b></span>`;
  const ALERTS = ["accident", "obstacle", "queue", "slow", "slippery", "difficult", "roadworks", "event"];
  const DEFAULT_ALERTS = ["accident", "obstacle", "queue", "slippery"];
  // Alerts shown in red; the others in orange.
  const SEVERE = new Set(["accident", "obstacle", "queue", "slippery"]);

  const langOf = (hass) => {
    const l = String((hass && ((hass.locale && hass.locale.language) || hass.language)) || "en").toLowerCase();
    return l.startsWith("sv") ? "sv" : "en";
  };
  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (v) => (v === null || v === undefined || v === "" || isNaN(Number(v)) ? null : Number(v));
  const speedColor = (v) => (v === null ? "#9e9e9e" : v >= 70 ? "#43a047" : v >= 50 ? "#9e9d24" : v >= 30 ? "#ef6c00" : "#e53935");

  /** "E 4", "e4" → "E4"; "Väg 267", "267", "Länsväg 267" → "267". */
  function roadKey(v) {
    if (v === null || v === undefined) return "";
    let s = String(v).toUpperCase().replace(/[\s\-_.]/g, "");
    s = s.replace(/^(LÄNSVÄG|LANSVAG|RIKSVÄG|RIKSVAG|VÄG|VAG|ROAD|RV|LV)/, "");
    return s;
  }
  /** Display form: "E4", "Väg 267". */
  function roadLabel(key, lang) {
    if (!key) return "";
    return /^\d+$/.test(key) ? (lang === "sv" ? `Väg ${key}` : `Road ${key}`) : key;
  }

  /** Distance (km) from a point to a polyline [[lat, lon], …] (equirectangular). */
  function lineKm(lat, lon, line) {
    const kx = 111.32 * Math.cos((lat * Math.PI) / 180), ky = 110.57;
    let best = Infinity;
    const pts = line.length > 1 ? line : [line[0], line[0]];
    for (let i = 1; i < pts.length; i++) {
      const ax = (pts[i - 1][1] - lon) * kx, ay = (pts[i - 1][0] - lat) * ky;
      const bx = (pts[i][1] - lon) * kx, by = (pts[i][0] - lat) * ky;
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      const t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
      best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
    }
    return best;
  }

  function fmtDate(iso, loc) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d)) return "";
    const today = d.toDateString() === new Date().toDateString();
    return today
      ? d.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString(loc, { day: "numeric", month: "short" });
  }

  /** Map points from the integration's websocket API (falls back to geo_location entities). */
  async function fetchPoints(hass, entryId) {
    try {
      const res = await hass.callWS({ type: "trafikverket_map/map_data", ...(entryId ? { entry_id: entryId } : {}) });
      return (res && res.items) || [];
    } catch (e) {
      return Object.values(hass.states).filter((s) => s.entity_id.startsWith("geo_location.") &&
        s.attributes.tv_type && (!entryId || s.attributes.config_entry_id === entryId));
    }
  }

  /** Road key of a point (or "" when it has none). */
  function pointRoad(p) {
    const a = p.attributes;
    if (a.tv_type === "flow") return roadKey(a.road);
    if (a.tv_type === "road" || a.tv_type === "situation") return roadKey(a.road_number);
    return "";
  }

  class TrafikverketRoadWatchCard extends HTMLElement {
    setConfig(config) {
      const show = Array.isArray(config.show) ? config.show.filter((s) => SECTIONS.includes(s)) : SECTIONS;
      const alerts = Array.isArray(config.alerts) ? config.alerts.filter((a) => ALERTS.includes(a)) : DEFAULT_ALERTS;
      this._config = {
        events: 5, road_works: true, slow_speed: 50, queue_speed: 30, grip_below: 0.3, hide_when_clear: false,
        ...config, show: show.length ? show : SECTIONS, alerts,
      };
      this._picked = null;
      this._expanded = false;
      this._trigger = null;
      if (this.shadowRoot) this.shadowRoot.innerHTML = "";
    }

    getCardSize() { return 6; }

    getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }

    set hass(hass) {
      this._hass = hass;
      const lang = langOf(hass);
      if (!this._dataChanged(lang)) return;
      this._refresh(lang);
    }

    _dataChanged(lang) {
      const states = this._hass.states;
      const c = this._config;
      let home = this._homeId && states[this._homeId];
      if (!home || !home.attributes.trafikverket_home || (c.entry && home.attributes.config_entry_id !== c.entry)) {
        home = Object.values(states).find(
          (s) => s.attributes.trafikverket_home && (!c.entry || s.attributes.config_entry_id === c.entry));
        this._homeId = home ? home.entity_id : null;
      }
      const ids = (home && home.attributes.entity_ids) || {};
      const usage = ids.data_usage && states[ids.data_usage];
      const sig = [lang, home && home.last_updated, usage && usage.last_updated].join("|");
      const now = Date.now();
      if (sig === this._trigger && this.shadowRoot && now - (this._lastFull || 0) < 60000) return false;
      this._trigger = sig;
      this._lastFull = now;
      return true;
    }

    async _refresh(lang) {
      const home = this._homeId ? this._hass.states[this._homeId] : null;
      const entryId = home ? home.attributes.config_entry_id : this._config.entry;
      const token = (this._token = (this._token || 0) + 1);
      const points = await fetchPoints(this._hass, entryId);
      if (token !== this._token) return;
      this._points = points.filter((p) => !entryId || p.attributes.config_entry_id === entryId);
      this._found = !!home;
      this._lang = lang;
      this._render();
    }

    /* ----------------------------------------------------------- road choice */

    _storageKey() { return `tvflow-roadwatch:${this._config.entry || "default"}:${this._config.title || ""}`; }

    _road() {
      if (this._config.road) return roadKey(this._config.road);
      if (this._picked === null) {
        try { this._picked = window.localStorage.getItem(this._storageKey()) || ""; } catch (e) { this._picked = ""; }
      }
      return this._picked;
    }

    _pick(key) {
      this._picked = key;
      this._expanded = false;
      try { key ? window.localStorage.setItem(this._storageKey(), key) : window.localStorage.removeItem(this._storageKey()); }
      catch (e) { /* storage unavailable */ }
      this._render();
    }

    /** Roads with data, most points first. */
    _roads() {
      const count = {};
      for (const p of this._points || []) {
        const k = pointRoad(p);
        if (k) count[k] = (count[k] || 0) + 1;
      }
      return Object.entries(count).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], undefined, { numeric: true }));
    }

    /* --------------------------------------------------------------- analysis */

    _collect(road) {
      const pts = this._points || [];
      const roads = pts.filter((p) => p.attributes.tv_type === "road" && pointRoad(p) === road);
      const sites = pts.filter((p) => p.attributes.tv_type === "flow" && pointRoad(p) === road);
      const events = pts.filter((p) => p.attributes.tv_type === "situation" && pointRoad(p) === road &&
        (this._config.road_works !== false || p.attributes.message_type !== "Vägarbete"));
      // Weather stations near any section (or site) of the road.
      const lines = [];
      for (const r of roads) for (const l of r.attributes.lines || []) if (l.length) lines.push(l);
      for (const s of sites) lines.push([[s.attributes.latitude, s.attributes.longitude]]);
      const weather = lines.length ? pts.filter((p) => {
        if (p.attributes.tv_type !== "weather") return false;
        const { latitude, longitude } = p.attributes;
        return lines.some((l) => lineKm(latitude, longitude, l) <= WEATHER_MATCH_KM);
      }) : [];
      return { roads, sites, events, weather };
    }

    _status(d) {
      const types = d.events.map((e) => e.attributes.message_type);
      const worst = Math.max(0, ...d.roads.map((r) => num(r.attributes.condition_code) || 0));
      const speeds = d.sites.map((s) => num(s.attributes.average_speed)).filter((v) => v !== null);
      const grip = d.weather.map((w) => num(w.attributes.grip)).filter((v) => v !== null);
      if (!d.roads.length && !d.sites.length && !d.events.length && !d.weather.length) return "unknown";
      if (types.includes("Olycka")) return "accident";
      if (worst >= 3 || types.includes("Hinder") || speeds.some((v) => v < 30) || grip.some((g) => g < 0.3)) return "warning";
      if (worst === 2 || types.length || speeds.some((v) => v < 50)) return "disturbance";
      return "clear";
    }

    /** Raised alerts for the road: [{ key, text, entity }], most serious first. */
    _alerts(d, t, lang) {
      const c = this._config, on = new Set(c.alerts), out = [];
      const place = (s) => s.attributes.place || s.attributes.location || s.attributes.site_label || s.attributes.site_id;
      const evText = (e) => {
        const a = e.attributes, bits = [a.header, a.location_text].filter(Boolean);
        return bits.length ? `: ${bits.join(" – ")}` : "";
      };
      const byType = (type) => d.events.filter((e) => e.attributes.message_type === type);
      if (on.has("accident")) for (const e of byType("Olycka")) out.push({ key: "accident", text: t.alert.accident(evText(e)), entity: e.entity_id });
      if (on.has("obstacle")) for (const e of byType("Hinder")) out.push({ key: "obstacle", text: t.alert.obstacle(evText(e)), entity: e.entity_id });
      const queueAt = num(c.queue_speed) ?? 30, slowAt = num(c.slow_speed) ?? 50;
      const speedOf = (s) => num(s.attributes.average_speed);
      const bySpeed = [...d.sites].filter((s) => speedOf(s) !== null).sort((a, b) => speedOf(a) - speedOf(b));
      if (on.has("queue")) for (const s of bySpeed.filter((s) => speedOf(s) < queueAt))
        out.push({ key: "queue", text: t.alert.queue(place(s), Math.round(speedOf(s))), entity: s.entity_id });
      if (on.has("slow")) for (const s of bySpeed.filter((s) => speedOf(s) < slowAt && !(on.has("queue") && speedOf(s) < queueAt)))
        out.push({ key: "slow", text: t.alert.slow(place(s), Math.round(speedOf(s))), entity: s.entity_id });
      const roadText = (r) => [r.attributes.condition_text || (CONDITION[num(r.attributes.condition_code)] || {})[lang],
        r.attributes.location_text].filter(Boolean).join(" – ");
      if (on.has("slippery")) {
        for (const r of d.roads.filter((r) => (num(r.attributes.condition_code) || 0) >= 3))
          out.push({ key: "slippery", text: t.alert.slippery(roadText(r)), entity: r.entity_id });
        const gripAt = num(c.grip_below) ?? 0.3;
        for (const w of d.weather.filter((w) => num(w.attributes.grip) !== null && num(w.attributes.grip) < gripAt))
          out.push({ key: "slippery", text: t.alert.grip(w.attributes.station || "", num(w.attributes.grip).toLocaleString(t.locale)), entity: w.entity_id });
      }
      if (on.has("difficult")) for (const r of d.roads.filter((r) => (num(r.attributes.condition_code) || 0) >= 2 &&
          !(on.has("slippery") && (num(r.attributes.condition_code) || 0) >= 3)))
        out.push({ key: "difficult", text: t.alert.difficult(roadText(r)), entity: r.entity_id });
      if (on.has("roadworks")) for (const e of byType("Vägarbete")) out.push({ key: "roadworks", text: t.alert.roadworks(evText(e)), entity: e.entity_id });
      if (on.has("event")) for (const e of d.events.filter((e) => !(
          (on.has("accident") && e.attributes.message_type === "Olycka") || (on.has("obstacle") && e.attributes.message_type === "Hinder") ||
          (on.has("roadworks") && e.attributes.message_type === "Vägarbete"))))
        out.push({ key: "event", text: t.alert.event(evText(e)), entity: e.entity_id });
      const rank = (k) => ALERTS.indexOf(k);
      return out.sort((a, b) => rank(a.key) - rank(b.key));
    }

    _banner(alerts, t) {
      if (!alerts.length) return "";
      const severe = alerts.some((a) => SEVERE.has(a.key));
      const color = severe ? "#e53935" : "#ef6c00";
      const shown = alerts.slice(0, 4);
      return `<div class="alert ${severe ? "severe" : ""}" role="alert" aria-label="${esc(t.alert_title(alerts.length))}">
        ${shown.map((a) => `<div class="ai" data-entity="${esc(a.entity)}" tabindex="0">${icon(ALERT_ICON[a.key], "", color, 18)}<span>${esc(a.text)}</span></div>`).join("")}
        ${alerts.length > shown.length ? `<div class="ai more-al">+${alerts.length - shown.length}</div>` : ""}
      </div>`;
    }

    /* ----------------------------------------------------------------- render */

    _render() {
      const lang = this._lang || "en";
      const t = I18N[lang];
      const c = this._config;
      const root = this.shadowRoot || this.attachShadow({ mode: "open" });
      const road = this._road();
      let body;
      let header = "";
      let alerts = [];

      if (!this._found) {
        body = `<div class="empty">${esc(t.not_found)}</div>`;
      } else if (!road) {
        const roads = this._roads();
        body = `<div class="pick"><div class="title">${esc(c.title || t.pick)}</div>` +
          (roads.length
            ? `<div class="muted">${esc(t.pick_hint)}</div><div class="chips">${roads.map(([k, n]) =>
                `<button class="chip" data-road="${esc(k)}">${esc(roadLabel(k, lang))} <span>${n}</span></button>`).join("")}</div>`
            : `<div class="muted">${esc(t.no_roads)}</div>`) + "</div>";
      } else {
        const d = this._collect(road);
        const status = this._status(d);
        alerts = this._alerts(d, t, lang);
        const title = c.title || roadLabel(road, lang);
        header = `<div class="head">
            <div class="shield${/^\d+$/.test(road) ? " num" : ""}">${esc(/^\d+$/.test(road) ? road : roadLabel(road, lang))}</div>
            <div class="ht">${c.title ? `<span class="name">${esc(title)}</span>` : ""}</div>
            <span class="status" style="--c:${STATUS_COLOR[status]}">${icon(STATUS_ICON[status], t.status[status], STATUS_COLOR[status], 18)}${esc(t.status[status])}</span>
            ${c.road ? "" : `<button class="change" title="${esc(t.change)}" aria-label="${esc(t.change)}">${icon("mdi:swap-horizontal", t.change)}</button>`}
          </div>`;
        body = status === "unknown"
          ? `<div class="empty">${esc(t.nothing(roadLabel(road, lang)))}</div>`
          : this._banner(alerts, t) + c.show.map((s) => this[`_${s}`](d, t, lang)).filter(Boolean).join("");
      }
      // Hidden until an alert is raised (only once a road is chosen and data is in).
      const hide = c.hide_when_clear && this._found && road && !alerts.length;
      this.style.display = hide ? "none" : "";
      const frame = !alerts.length ? "" : alerts.some((a) => SEVERE.has(a.key)) ? "frame-severe" : "frame-warn";

      root.innerHTML = `
        <style>
          ha-card { display: block; overflow: hidden; color: var(--primary-text-color); padding-bottom: 4px; }
          .empty, .pick { padding: 16px; }
          .muted { color: var(--secondary-text-color); font-size: .9em; }
          .pick .title { font-size: 1.2em; margin-bottom: 6px; }
          .chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
          .chip { all: unset; cursor: pointer; padding: 6px 12px; border-radius: 16px; font-weight: 500;
                  background: var(--secondary-background-color, rgba(127,127,127,.12)); }
          .chip span { opacity: .55; font-weight: 400; margin-left: 4px; }
          .chip:hover, .chip:focus-visible { outline: 2px solid var(--primary-color); }
          .head { display: flex; align-items: center; gap: 10px; padding: 10px 12px 6px; }
          .shield { background: #2e7d32; color: #fff; font-weight: 700; padding: 2px 8px; border-radius: 5px;
                    border: 2px solid #fff; box-shadow: 0 0 0 1px #2e7d32; white-space: nowrap; }
          .ht { flex: 1; min-width: 0; }
          .name { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: block; }
          .status { display: inline-flex; align-items: center; gap: 4px; font-weight: 500; color: var(--c); white-space: nowrap; font-size: .9em; }
          .change { all: unset; cursor: pointer; color: var(--secondary-text-color); display: inline-flex; padding: 2px; border-radius: 50%; }
          .change:hover, .change:focus-visible { color: var(--primary-color); }
          .row { display: flex; gap: 10px; align-items: flex-start; padding: 6px 12px; }
          .row > ha-icon { color: var(--secondary-text-color); flex: none; margin-top: 1px; }
          .rc { flex: 1; min-width: 0; }
          .line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-height: 24px; }
          .cnt { margin-left: auto; font-size: .8em; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
          .wn { display: inline-flex; align-items: center; gap: 3px; color: #ef6c00; font-size: .85em; }
          .bar { display: flex; height: 4px; border-radius: 2px; overflow: hidden; margin-top: 4px; gap: 2px; }
          .bar i { display: block; height: 100%; }
          .sub { font-size: .82em; color: var(--secondary-text-color); margin-top: 3px; display: flex; align-items: center; gap: 4px; }
          .kvs { display: flex; flex-wrap: wrap; gap: 2px 16px; align-items: center; min-height: 24px; }
          .kv { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; font-variant-numeric: tabular-nums; }
          .kv ha-icon { color: var(--secondary-text-color); }
          .kv b { font-weight: 500; }
          .kv b.s { font-weight: 400; font-size: .9em; }
          .kv small { font-weight: 400; color: var(--secondary-text-color); font-size: .8em; }
          .events { padding: 2px 6px 4px; }
          .ev { display: flex; gap: 8px; align-items: center; padding: 4px 6px; cursor: pointer; border-radius: 6px; }
          .ev:hover, .ev:focus-visible { background: var(--secondary-background-color, rgba(127,127,127,.08)); outline: none; }
          .ev ha-icon { flex: none; --mdc-icon-size: 20px; }
          .et { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .92em; }
          .et small { color: var(--secondary-text-color); }
          .ed { font-size: .78em; color: var(--secondary-text-color); white-space: nowrap; }
          .more { all: unset; cursor: pointer; color: var(--primary-color); font-weight: 500; font-size: .85em; padding: 2px 6px; }
          .ok { color: var(--secondary-text-color); }
          ha-card.frame-warn { box-shadow: 0 0 0 2px #ef6c00; }
          ha-card.frame-severe { box-shadow: 0 0 0 2px #e53935; }
          .alert { margin: 2px 10px 6px; padding: 6px 10px; border-radius: 8px; background: rgba(239,108,0,.14); border-left: 3px solid #ef6c00; }
          .alert.severe { background: rgba(229,57,53,.15); border-left-color: #e53935; }
          .alert .ai { display: flex; align-items: center; gap: 6px; padding: 2px 0; cursor: pointer; font-size: .92em; }
          .alert .ai:hover span, .alert .ai:focus-visible span { text-decoration: underline; }
          .alert .ai:focus-visible { outline: none; }
          .alert .more-al { cursor: default; color: var(--secondary-text-color); padding-left: 24px; }
          .alert.severe .ai:first-child ha-icon { animation: tvpulse 1.6s infinite; }
          @keyframes tvpulse { 50% { opacity: .35; } }
          @media (prefers-reduced-motion: reduce) { .alert .ai ha-icon { animation: none !important; } }
          .shield.num { background: #1565c0; box-shadow: 0 0 0 1px #1565c0; }
          .click { cursor: pointer; }
        </style>
        <ha-card class="${frame}">${header}${body}</ha-card>`;

      root.querySelectorAll(".chip").forEach((b) => b.addEventListener("click", () => this._pick(b.dataset.road)));
      const ch = root.querySelector(".change");
      if (ch) ch.addEventListener("click", () => this._pick(""));
      root.querySelectorAll("[data-entity]").forEach((el) => {
        const open = () => this._details(el.dataset.entity);
        el.addEventListener("click", open);
        el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
      });
      const m = root.querySelector(".more");
      if (m) m.addEventListener("click", () => { this._expanded = !this._expanded; this._render(); });
    }

    _condition(d, t, lang) {
      if (!d.roads.length) return "";
      const byCode = {};
      for (const r of d.roads) { const k = num(r.attributes.condition_code) || 1; byCode[k] = (byCode[k] || 0) + 1; }
      const worstRoad = [...d.roads].sort((a, b) => (num(b.attributes.condition_code) || 0) - (num(a.attributes.condition_code) || 0))[0];
      const worst = num(worstRoad.attributes.condition_code) || 1;
      const info = CONDITION[worst] || CONDITION[1];
      const warnings = [...new Set(d.roads.flatMap((r) => [r.attributes.warning, r.attributes.cause]).filter(Boolean)
        .flatMap((w) => String(w).split(/,\s*/)))].slice(0, 3);
      const bar = [1, 2, 3, 4].filter((k) => byCode[k]).map((k) =>
        `<i style="flex:${byCode[k]};background:${CONDITION[k].color}"></i>`).join("");
      const where = worst > 1 && worstRoad.attributes.location_text ? worstRoad.attributes.location_text : "";
      return `<div class="row" title="${esc(t.sec.condition)}">
        ${icon(COND_ICON[worst] || "mdi:road-variant", t.sec.condition, info.color)}
        <div class="rc">
          <div class="line click" data-entity="${esc(worstRoad.entity_id)}" tabindex="0">
            <b>${esc(worstRoad.attributes.condition_text || info[lang])}</b>
            ${warnings.length ? `<span class="wn">${icon("mdi:alert", "", "#ef6c00", 16)}${esc(warnings.join(" · "))}</span>` : ""}
            <span class="cnt" title="${esc(t.sections_normal(byCode[1] || 0, d.roads.length))}">${byCode[1] || 0}/${d.roads.length}</span>
          </div>
          <div class="bar">${bar}</div>
          ${where ? `<div class="sub">${esc(where)}</div>` : ""}
        </div></div>`;
    }

    _weather(d, t) {
      if (!d.weather.length) return "";
      const loc = t.locale;
      const vals = (k) => d.weather.map((w) => num(w.attributes[k])).filter((v) => v !== null);
      const min = (k) => { const v = vals(k); return v.length ? Math.min(...v) : null; };
      const surface = min("surface_temperature"), air = min("air_temperature"), grip = min("grip");
      const precip = [...new Set(d.weather.map((w) => w.attributes.precipitation_text)
        .filter((p) => p && !/^(ingen|no|none|uppehåll)/i.test(p)))];
      const f = (v, dec, unit) => (v === null ? "–" : `${v.toLocaleString(loc, { maximumFractionDigits: dec })}${unit}`);
      const cold = (v) => (v !== null && v <= 0 ? "#1e88e5" : "");
      const gripColor = grip === null ? "" : grip < 0.3 ? "#e53935" : grip < 0.5 ? "#ef6c00" : "";
      const pIcon = !precip.length ? "mdi:weather-cloudy" : precip.some((p) => /snö|snow/i.test(p))
        ? (precip.some((p) => /regn|rain/i.test(p)) ? "mdi:weather-snowy-rainy" : "mdi:weather-snowy") : "mdi:weather-rainy";
      return `<div class="row" title="${esc(t.sec.weather)} · ${esc(t.stations(d.weather.length))}">
        ${icon("mdi:weather-partly-snowy-rainy", `${t.sec.weather} · ${t.stations(d.weather.length)}`)}
        <div class="rc kvs">
          ${chip("mdi:road", `${t.surface} (${t.lowest.toLowerCase()})`, f(surface, 1, "°"), cold(surface))}
          ${chip("mdi:thermometer", t.air, f(air, 1, "°"), cold(air))}
          ${grip !== null ? chip("mdi:car-traction-control", t.grip, f(grip, 2, ""), gripColor) : ""}
          ${chip(pIcon, t.precip, precip.length ? precip.join(", ") : t.none_precip, "", true)}
        </div></div>`;
    }

    _traffic(d, t) {
      if (!d.sites.length) return "";
      const loc = t.locale;
      let wsum = 0, wsp = 0, flow = 0;
      for (const s of d.sites) {
        const v = num(s.attributes.average_speed), f = num(s.attributes.flow) || 0;
        flow += f;
        if (v !== null) { wsp += v * Math.max(f, 1); wsum += Math.max(f, 1); }
      }
      const avg = wsum ? wsp / wsum : null;
      const slowest = [...d.sites].filter((s) => num(s.attributes.average_speed) !== null)
        .sort((a, b) => num(a.attributes.average_speed) - num(b.attributes.average_speed))[0];
      const low = slowest ? num(slowest.attributes.average_speed) : null;
      const place = (s) => s.attributes.place || s.attributes.location || s.attributes.site_label || s.attributes.site_id;
      const queueAt = num(this._config.queue_speed) ?? 30, slowAt = num(this._config.slow_speed) ?? 50;
      const queues = d.sites.filter((s) => num(s.attributes.average_speed) !== null && num(s.attributes.average_speed) < queueAt);
      const slow = d.sites.filter((s) => { const v = num(s.attributes.average_speed); return v !== null && v >= queueAt && v < slowAt; });
      const f = (v) => (v === null ? "–" : Math.round(v).toLocaleString(loc));
      const names = (list) => [...new Set(list.map(place))].slice(0, 3).join(", ");
      const note = queues.length ? `<div class="sub" style="color:#e53935">${icon("mdi:car-brake-alert", "", "#e53935", 16)}${esc(t.queue_at(names(queues)))}</div>`
        : slow.length ? `<div class="sub" style="color:#ef6c00">${icon("mdi:speedometer-slow", "", "#ef6c00", 16)}${esc(t.slow_at(names(slow)))}</div>` : "";
      return `<div class="row" title="${esc(t.sec.traffic)} · ${esc(t.sites(d.sites.length))}">
        ${icon("mdi:car-multiple", `${t.sec.traffic} · ${t.sites(d.sites.length)}`)}
        <div class="rc"><div class="kvs">
          ${chip("mdi:speedometer", `${t.avg} km/h`, f(avg), speedColor(avg))}
          <span class="click" ${slowest ? `data-entity="${esc(slowest.entity_id)}" tabindex="0"` : ""}>${chip("mdi:speedometer-slow",
            `${t.lowest} km/h${slowest ? ` – ${place(slowest)}` : ""}`, f(low), speedColor(low))}</span>
          ${chip("mdi:swap-vertical-bold", t.veh_h, `${f(flow)}<small>/h</small>`, "", false, true)}
        </div>${note}</div></div>`;
    }

    _events(d, t) {
      const loc = t.locale;
      const list = [...d.events].sort((a, b) =>
        (EVENT_RANK[a.attributes.message_type] ?? 3) - (EVENT_RANK[b.attributes.message_type] ?? 3) ||
        (num(a.state) || 0) - (num(b.state) || 0));
      if (!list.length) {
        return `<div class="row">${icon("mdi:check-circle-outline", t.sec.events, "#43a047")}<div class="rc sub ok">${esc(t.no_events)}</div></div>`;
      }
      const limit = Number(this._config.events) > 0 && !this._expanded ? Number(this._config.events) : list.length;
      const rows = list.slice(0, limit).map((e) => {
        const a = e.attributes;
        const type = t.types[a.message_type] || a.message_type_text || a.message_type || "";
        const when = a.end_time ? t.until(fmtDate(a.end_time, loc))
          : a.until_further_notice ? t.further : a.start_time ? t.since(fmtDate(a.start_time, loc)) : "";
        const what = [a.header && a.header !== type ? a.header : "", a.location_text].filter(Boolean).join(" · ") || type;
        const km = num(e.state) === null ? "" : `${num(e.state).toLocaleString(loc, { maximumFractionDigits: 1 })} ${t.km}`;
        return `<div class="ev" data-entity="${esc(e.entity_id)}" tabindex="0" title="${esc(type)}">
          ${icon(EVENT_ICON[a.message_type] || "mdi:information-outline", type, EVENT_COLOR[a.message_type] || "#1e88e5")}
          <span class="et">${esc(what)}${a.temporary_limit ? ` <small>· ${esc(a.temporary_limit)}</small>` : ""}</span>
          <span class="ed">${esc([when, km].filter(Boolean).join(" · "))}</span>
        </div>`;
      }).join("");
      const more = Number(this._config.events) > 0 && list.length > Number(this._config.events)
        ? `<button class="more">${esc(this._expanded ? t.show_less : t.show_all(list.length))}</button>` : "";
      return `<div class="events">${rows}${more}</div>`;
    }

    _details(entityId) {
      const point = (this._points || []).find((p) => p.entity_id === entityId);
      if (point && window.tvPointDialog) { window.tvPointDialog.open(this._hass, point, this); return; }
      if (entityId && this._hass.states[entityId]) {
        this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId } }));
      }
    }

    static getStubConfig() { return { road: "E4" }; }
  }

  if (!customElements.get("trafikverket-road-watch-card")) {
    customElements.define("trafikverket-road-watch-card", TrafikverketRoadWatchCard);
    window.customCards = window.customCards || [];
    window.customCards.push({
      type: "trafikverket-road-watch-card",
      name: I18N.en.card_name,
      description: I18N.en.card_desc,
      preview: false,
    });
  }
})();

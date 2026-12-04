/*
 * Trafikverket Trafikkarta – "Traffic right now" card: all measurement sites in a sortable table
 *
 *   type: custom:trafikverket-sites-card
 *   title: Trafik just nu       # optional
 *   sort: distance              # distance (default) | name | speed | flow
 *   order: asc                  # asc | desc (default: the column's natural order)
 *   limit: 10                   # rows before "Show all" (0 = all)
 *   entry: <config_entry_id>    # optional, if you have several locations
 *
 * Click a column heading to sort by it (again to reverse); the choice is remembered
 * in the browser. Click a row for the details window (speed history, lanes).
 * Sites are named by road and place (e.g. "E4 Upplands Väsby") when the integration
 * has looked them up, otherwise by id.
 *
 * The UI follows Home Assistant's language: Swedish for "sv", English otherwise.
 */

(() => {
  const I18N = {
    sv: {
      locale: "sv-SE",
      title: "Trafik just nu",
      card_name: "Trafikverket Trafik just nu",
      card_desc: "Alla mätpunkter inom radien i en sorterbar tabell: väg och ort, hastighet, flöde och avstånd.",
      not_found: "Hittar ingen Trafikverket Trafikkarta-integration.",
      no_sites: "Inga mätpunkter inom radien just nu.",
      col: { name: "Mätpunkt", speed: "km/h", flow: "fordon/h", distance: "Avstånd" },
      sort_by: (c) => `Sortera på ${c}`,
      site: "Mätpunkt", both: "båda riktningar", queue: "kö",
      show_all: (n) => `Visa alla (${n})`, show_less: "Visa färre",
      side: { northBound: "norrut", southBound: "söderut", eastBound: "österut", westBound: "västerut" },
    },
    en: {
      locale: "en-GB",
      title: "Traffic right now",
      card_name: "Trafikverket Traffic right now",
      card_desc: "All measurement sites within the radius in a sortable table: road and place, speed, flow and distance.",
      not_found: "No Trafikverket Trafikkarta integration found.",
      no_sites: "No measurement sites within the radius right now.",
      col: { name: "Site", speed: "km/h", flow: "veh/h", distance: "Distance" },
      sort_by: (c) => `Sort by ${c}`,
      site: "Site", both: "both directions", queue: "queue",
      show_all: (n) => `Show all (${n})`, show_less: "Show fewer",
      side: { northBound: "northbound", southBound: "southbound", eastBound: "eastbound", westBound: "westbound" },
    },
  };
  const COLUMNS = ["name", "speed", "flow", "distance"];
  // Natural first-click order per column.
  const DEFAULT_ORDER = { name: "asc", speed: "asc", flow: "desc", distance: "asc" };

  const langOf = (hass) => {
    const l = String((hass && ((hass.locale && hass.locale.language) || hass.language)) || "en").toLowerCase();
    return l.startsWith("sv") ? "sv" : "en";
  };
  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (v) => (v === null || v === undefined || v === "" || isNaN(Number(v)) ? null : Number(v));
  const speedColor = (v) => (v === null ? "#9e9e9e" : v >= 70 ? "#43a047" : v >= 50 ? "#9e9d24" : v >= 30 ? "#ef6c00" : "#e53935");
  const siteLabel = (a) => {
    const n = (a.site_ids || []).length - 1;
    return n > 0 ? `${a.site_id} +${n}` : String(a.site_id);
  };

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

  class TrafikverketSitesCard extends HTMLElement {
    setConfig(config) {
      const sort = COLUMNS.includes(config.sort) ? config.sort : "distance";
      this._config = {
        limit: 10,
        ...config,
        sort,
        order: config.order === "asc" || config.order === "desc" ? config.order : DEFAULT_ORDER[sort],
      };
      this._sort = null; // loaded from the browser on first render
      this._expanded = false;
      this._trigger = null;
      if (this.shadowRoot) this.shadowRoot.innerHTML = "";
    }

    getCardSize() { return 5; }

    getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }

    set hass(hass) {
      this._hass = hass;
      const lang = langOf(hass);
      if (!this._dataChanged(lang)) return;
      this._refresh(lang);
    }

    /** True when the integration fetched new data (home / data usage sensor changed) or once a minute. */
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
      this._points = points;
      this._sites = points.filter((p) => p.attributes.tv_type === "flow" && (!entryId || p.attributes.config_entry_id === entryId));
      this._found = !!home;
      this._lang = lang;
      this._render();
    }

    /* --------------------------------------------------------------- sorting */

    _storageKey() {
      return `tvflow-sites-sort:${this._config.entry || "default"}:${this._config.title || ""}`;
    }

    _currentSort() {
      if (!this._sort) {
        this._sort = { by: this._config.sort, order: this._config.order };
        try {
          const saved = JSON.parse(window.localStorage.getItem(this._storageKey()) || "null");
          if (saved && COLUMNS.includes(saved.by) && (saved.order === "asc" || saved.order === "desc")) this._sort = saved;
        } catch (e) { /* storage unavailable */ }
      }
      return this._sort;
    }

    _setSort(by) {
      const cur = this._currentSort();
      this._sort = cur.by === by
        ? { by, order: cur.order === "asc" ? "desc" : "asc" }
        : { by, order: DEFAULT_ORDER[by] };
      try { window.localStorage.setItem(this._storageKey(), JSON.stringify(this._sort)); } catch (e) { /* ignore */ }
      this._render();
    }

    _sorted(t) {
      const { by, order } = this._currentSort();
      const name = (s) => (s.attributes.location || `${t.site} ${siteLabel(s.attributes)}`).toLocaleLowerCase(t.locale);
      const value = {
        name,
        speed: (s) => num(s.attributes.average_speed),
        flow: (s) => num(s.attributes.flow),
        distance: (s) => num(s.state),
      }[by];
      const dir = order === "asc" ? 1 : -1;
      return [...this._sites].sort((x, y) => {
        const a = value(x), b = value(y);
        // Missing values last, whatever the order.
        if (a === null || b === null) return a === null ? (b === null ? 0 : 1) : -1;
        const c = typeof a === "string" ? a.localeCompare(b, t.locale, { numeric: true }) : a - b;
        return c * dir || (num(x.state) || 0) - (num(y.state) || 0);
      });
    }

    /* ---------------------------------------------------------------- render */

    _direction(a, t) {
      const sides = [...new Set((a.lanes || []).map((l) => l.side).filter(Boolean))];
      if (sides.length === 1) return t.side[sides[0]] || "";
      return sides.length > 1 ? t.both : "";
    }

    _render() {
      const t = I18N[this._lang || "en"];
      const root = this.shadowRoot || this.attachShadow({ mode: "open" });
      const c = this._config;
      const title = c.title !== undefined ? c.title : t.title;
      if (!this._found) {
        root.innerHTML = `<ha-card>${title ? `<h1 class="card-header">${esc(title)}</h1>` : ""}<div class="empty">${esc(t.not_found)}</div></ha-card>`;
        return;
      }
      const sort = this._currentSort();
      const rows = this._sorted(t);
      const limit = Number(c.limit) > 0 && !this._expanded ? Number(c.limit) : rows.length;
      const shown = rows.slice(0, limit);
      const fmt = (v, d) => (v === null ? "–" : v.toLocaleString(t.locale, { maximumFractionDigits: d }));

      const head = COLUMNS.map((col) => {
        const active = sort.by === col;
        const arrow = active ? (sort.order === "asc" ? "▲" : "▼") : "↕";
        const aria = active ? (sort.order === "asc" ? "ascending" : "descending") : "none";
        return `<th class="${col}${active ? " active" : ""}" aria-sort="${aria}">
          <button data-col="${col}" title="${esc(t.sort_by(t.col[col]))}">${esc(t.col[col])}<span class="arrow">${arrow}</span></button></th>`;
      }).join("");

      const body = shown.map((s) => {
        const a = s.attributes;
        const speed = num(a.average_speed);
        const dir = this._direction(a, t);
        const name = a.location || `${t.site} ${siteLabel(a)}`;
        const sub = [a.location ? siteLabel(a) : "", dir].filter(Boolean).join(" · ");
        const queue = speed !== null && speed < 30;
        return `<tr data-entity="${esc(s.entity_id)}" tabindex="0">
          <td class="name"><div class="cell"><span class="dot" style="background:${speedColor(speed)}"></span>
            <span class="nm"><span class="main">${esc(name)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ""}</span></div></td>
          <td class="speed"><b style="color:${speedColor(speed)}">${fmt(speed, 0)}</b>${queue ? `<span class="q">${esc(t.queue)}</span>` : ""}</td>
          <td class="flow">${fmt(num(a.flow), 0)}</td>
          <td class="distance">${fmt(num(s.state), 1)} km</td>
        </tr>`;
      }).join("");

      const more = Number(c.limit) > 0 && rows.length > Number(c.limit)
        ? `<button class="more">${esc(this._expanded ? t.show_less : t.show_all(rows.length))}</button>` : "";

      root.innerHTML = `
        <style>
          ha-card { overflow: hidden; color: var(--primary-text-color); }
          .card-header, table { color: var(--primary-text-color); }
          .card-header { margin: 0; padding: 16px 16px 8px; font-size: 1.4em; font-weight: 400; line-height: 1.3; }
          .empty { padding: 8px 16px 16px; color: var(--secondary-text-color); }
          table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
          th { padding: 0; text-align: right; font-weight: 500; font-size: .85em; color: var(--secondary-text-color);
               border-bottom: 1px solid var(--divider-color, rgba(0,0,0,.12)); white-space: nowrap; }
          th.name { text-align: left; }
          th button { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 4px;
                      width: 100%; justify-content: inherit; padding: 8px 12px; cursor: pointer; }
          th.name button { justify-content: flex-start; padding-left: 16px; }
          th:not(.name) button { justify-content: flex-end; }
          th button:hover, th button:focus-visible { color: var(--primary-text-color); }
          th button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; border-radius: 4px; }
          th.active { color: var(--primary-text-color); }
          .arrow { font-size: .8em; opacity: .45; }
          th.active .arrow { opacity: 1; color: var(--primary-color); }
          td { padding: 10px 12px; text-align: right; white-space: nowrap; vertical-align: middle;
               border-bottom: 1px solid var(--divider-color, rgba(0,0,0,.06)); }
          tr:last-child td { border-bottom: 0; }
          tbody tr { cursor: pointer; }
          tbody tr:hover, tbody tr:focus-visible { background: var(--secondary-background-color, rgba(127,127,127,.08)); outline: none; }
          td.name { text-align: left; padding-left: 16px; white-space: normal; width: 100%; }
          .cell { display: flex; align-items: center; gap: 10px; }
          .dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
          .nm { display: flex; flex-direction: column; min-width: 0; }
          .main { font-weight: 500; overflow: hidden; text-overflow: ellipsis; }
          .sub { font-size: .8em; color: var(--secondary-text-color); }
          td.speed b { font-size: 1.1em; }
          .q { display: block; font-size: .75em; color: #e53935; }
          td.distance { padding-right: 16px; color: var(--secondary-text-color); }
          th.distance button { padding-right: 16px; }
          .more { all: unset; display: block; width: 100%; box-sizing: border-box; padding: 10px 16px 14px;
                  color: var(--primary-color); cursor: pointer; font-weight: 500; text-align: center; }
          @media (max-width: 420px) { td, th button { padding-left: 6px; padding-right: 6px; } td.flow, th.flow { display: none; } }
        </style>
        <ha-card>
          ${title ? `<h1 class="card-header">${esc(title)}</h1>` : ""}
          ${rows.length ? `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>${more}`
                        : `<div class="empty">${esc(t.no_sites)}</div>`}
        </ha-card>`;

      root.querySelectorAll("th button").forEach((b) => b.addEventListener("click", () => this._setSort(b.dataset.col)));
      root.querySelectorAll("tbody tr").forEach((tr) => {
        const open = () => this._details(tr.dataset.entity);
        tr.addEventListener("click", open);
        tr.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
      });
      const m = root.querySelector(".more");
      if (m) m.addEventListener("click", () => { this._expanded = !this._expanded; this._render(); });
    }

    _details(entityId) {
      const point = (this._sites || []).find((p) => p.entity_id === entityId);
      if (point && window.tvPointDialog) { window.tvPointDialog.open(this._hass, point, this); return; }
      if (entityId && this._hass.states[entityId]) {
        this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId } }));
      }
    }

    static getStubConfig() { return { sort: "distance", limit: 10 }; }
  }

  if (!customElements.get("trafikverket-sites-card")) {
    customElements.define("trafikverket-sites-card", TrafikverketSitesCard);
    window.customCards = window.customCards || [];
    window.customCards.push({
      type: "trafikverket-sites-card",
      name: I18N.en.card_name,
      description: I18N.en.card_desc,
      preview: false,
    });
  }
})();

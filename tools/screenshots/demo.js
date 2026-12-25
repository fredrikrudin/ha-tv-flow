// Demo data for documentation screenshots (fictional situation along E4 north of Stockholm).
const q = new URLSearchParams(location.search);
const lang = q.get("lang") || "sv";
const now = Date.now(), iso = (h) => new Date(now + h * 3600e3).toISOString();
const sv = lang === "sv";
let n = 0;
const P = (type, a, km) => ({ entity_id: `trafikverket_map.${type}_${++n}`, state: String(km), last_updated: String(n),
  attributes: { tv_type: type, config_entry_id: "E1", tv_key: `${type}_${n}`, ...a } });
const lanes = (sp, fl) => [
  { site_id: 0, side: "northBound", lane: "lane1", vehicle_type: "anyVehicle", speed: sp + 4, flow: Math.round(fl * .32) },
  { site_id: 0, side: "northBound", lane: "lane2", vehicle_type: "anyVehicle", speed: sp + 9, flow: Math.round(fl * .18) },
  { site_id: 0, side: "southBound", lane: "lane1", vehicle_type: "anyVehicle", speed: sp - 6, flow: Math.round(fl * .31) },
  { site_id: 0, side: "southBound", lane: "lane2", vehicle_type: "anyVehicle", speed: sp - 1, flow: Math.round(fl * .19) }];
const flow = (id, road, place, lat, lon, km, sp, fl, ids) => P("flow", {
  site_id: id, site_ids: ids || [id], site_label: ids && ids.length > 1 ? `${id} +${ids.length - 1}` : String(id),
  road, place, location: `${road} ${place}`, friendly_name: `${sv ? "Trafikflöde" : "Traffic flow"} ${road} ${place} (${id})`,
  average_speed: sp, min_speed: sp - 9, flow: fl, data_quality: "good", latitude: lat, longitude: lon,
  measurement_time: iso(-0.06), lanes: lanes(sp, fl).map((l, j) => ({ ...l, site_id: (ids || [id])[j % (ids || [id]).length] })),
  icon_picture: `trafikverket_map/icons/flow-${sp >= 70 ? "fast" : sp >= 50 ? "medium" : sp >= 30 ? "slow" : "crawl"}.svg` }, km);
const items = [
  flow(1703, "E4", "Upplands Väsby", 59.517, 17.905, 2.1, 97, 3060, [1703, 1704, 1705, 1706]),
  flow(1824, "E4", "Rotebro", 59.476, 17.893, 4.6, 24, 1380),
  flow(1702, "E4", "Arlanda", 59.610, 17.935, 8.7, 95, 2520, [1702, 1708]),
  flow(1694, "E18", "Täby", 59.448, 18.060, 11.3, 74, 3540),
  flow(1698, "Väg 267", "Sollentuna", 59.461, 17.880, 6.8, 46, 900),
  flow(1950, "Väg 273", "Märsta", 59.620, 17.870, 9.4, 68, 640),
  P("road", { road_number: "E4", condition_code: 1, condition_text: sv ? "Normalt" : "Normal", latitude: 59.50, longitude: 17.90,
    location_text: "Sollentuna – Upplands Väsby", lines: [[[59.43, 17.89], [59.476, 17.893], [59.517, 17.905], [59.55, 17.92]]] }, 2.5),
  P("road", { road_number: "E4", condition_code: 3, condition_text: sv ? "Mycket besvärligt" : "Very difficult", warning: "Halka", cause: "Snöfall",
    measure: "Saltning pågår", location_text: "Upplands Väsby – Arlanda", latitude: 59.58, longitude: 17.93,
    lines: [[[59.55, 17.92], [59.58, 17.93], [59.61, 17.935]]] }, 5.8),
  P("road", { road_number: "E4", condition_code: 2, condition_text: sv ? "Besvärligt (risk för)" : "Difficult (risk of)", warning: "Halka",
    location_text: "Arlanda – Märsta", latitude: 59.63, longitude: 17.94, lines: [[[59.61, 17.935], [59.66, 17.95]]] }, 9.9),
  P("road", { road_number: "Väg 267", condition_code: 1, condition_text: sv ? "Normalt" : "Normal", latitude: 59.46, longitude: 17.86,
    lines: [[[59.455, 17.80], [59.461, 17.88], [59.47, 17.95]]] }, 6.2),
  P("road", { road_number: "E18", condition_code: 2, condition_text: sv ? "Besvärligt (risk för)" : "Difficult (risk of)", warning: "Halka",
    location_text: "Täby – Arninge", latitude: 59.45, longitude: 18.06, lines: [[[59.42, 18.02], [59.448, 18.06], [59.47, 18.09]]] }, 11.0),
  P("situation", { road_number: "E4", message_type: "Olycka", message_type_text: sv ? "Olycka" : "Accident", header: sv ? "Trafikolycka" : "Traffic accident",
    message: "Olycka med två fordon. Ett körfält avstängt.", location_text: sv ? "Norrgående vid Rotebro" : "Northbound at Rotebro",
    severity_text: "Stor påverkan", start_time: iso(-0.4), is_warning: true, latitude: 59.478, longitude: 17.894,
    friendly_name: sv ? "Olycka E4" : "Accident E4", icon_picture: "trafikverket_map/icons/event-accident.svg" }, 4.5),
  P("situation", { road_number: "E4", message_type: "Vägarbete", message_type_text: sv ? "Vägarbete" : "Road works", header: "Beläggningsarbete",
    message: "Vägarbete med trafikljus. Räkna med fördröjning upp till 10 minuter.", location_text: "Mellan Arlanda och Märsta",
    temporary_limit: sv ? "50 km/h" : "50 km/h", severity_text: "Liten påverkan", start_time: iso(-50), end_time: iso(24 * 9 + 3),
    web_link: "https://www.trafikverket.se", latitude: 59.635, longitude: 17.94,
    friendly_name: sv ? "Vägarbete E4 Arlanda" : "Road works E4 Arlanda", icon_picture: "trafikverket_map/icons/event-roadworks.svg" }, 10.4),
  P("situation", { road_number: "Väg 267", message_type: "Vägarbete", message_type_text: sv ? "Vägarbete" : "Road works", header: "Vägarbete",
    location_text: "Rotebro trafikplats", start_time: iso(-120), until_further_notice: true, latitude: 59.47, longitude: 17.90 }, 4.9),
  P("situation", { road_number: "E18", message_type: "Hinder", message_type_text: sv ? "Hinder" : "Obstacle", header: "Föremål på vägen",
    location_text: "Södergående vid Täby", start_time: iso(-0.2), latitude: 59.45, longitude: 18.055 }, 11.4),
  P("weather", { station: "Rotebro", air_temperature: -1.8, surface_temperature: -3.1, humidity: 93, dewpoint: -2.7, wind_speed: 4.2, wind_gust: 7.9,
    wind_direction: 340, precipitation: "snow", precipitation_text: sv ? "Snö" : "Snow", visibility: 1800, grip: 0.38,
    sample: iso(-0.15), latitude: 59.479, longitude: 17.897, friendly_name: sv ? "Väderstation Rotebro" : "Weather station Rotebro" }, 4.3),
  P("weather", { station: "Arlanda", air_temperature: -2.4, surface_temperature: -2.9, humidity: 89, wind_speed: 5.1, wind_gust: 9.4,
    precipitation_text: sv ? "Snö" : "Snow", grip: 0.29, sample: iso(-0.15), latitude: 59.612, longitude: 17.94 }, 8.9),
];
// Speed history (24 h) for the details window, and recorder history for the traffic card.
const hist = [];
for (let i = 0; i <= 24 * 12; i++) {
  const t = now - (24 * 60 - i * 5) * 60e3, d = new Date(t), h = d.getHours() + d.getMinutes() / 60;
  const rush = Math.exp(-((h - 7.8) ** 2) / 0.5) + 0.8 * Math.exp(-((h - 16.6) ** 2) / 0.7);
  const sp = Math.round(96 - 52 * rush + Math.sin(i / 4) * 1.5 + Math.sin(i / 11) * 2);
  hist.push({ t: d.toISOString(), speed: sp, min_speed: Math.round(sp - 10 - 22 * rush), flow: 2000 });
}
const recorder = (ents) => {
  const out = {};
  for (const e of ents) {
    const rows = [];
    for (let i = 0; i <= 36; i++) {
      const t = now / 1000 - (180 - i * 5) * 60;
      const v = e.includes("speed") ? 66 + 10 * Math.sin(i / 6) - (i > 28 ? (i - 28) * 2.2 : 0) : 12000 + 2500 * Math.sin(i / 7) + i * 60;
      rows.push({ s: String(Math.round(v)), lu: t });
    }
    out[e] = rows;
  }
  return out;
};
const ids = { flow_sites: "sensor.tv_flow_flow_sites", data_usage: "sensor.tv_flow_data_usage", average_speed: "sensor.tv_flow_average_speed",
  lowest_speed: "sensor.tv_flow_lowest_speed", total_flow: "sensor.tv_flow_total_flow", road_condition: "sensor.tv_flow_road_condition",
  response_size: "sensor.tv_flow_response_size" };
const homeAttrs = { trafikverket_home: true, config_entry_id: "E1", home_latitude: 59.505, home_longitude: 17.91, radius_km: 12,
  weather_radius_km: 20, scan_interval_min: 5, map_style: "osm", map_entities: "icons", map_height: 420, map_zoom_margin_km: 2, entity_ids: ids };
const st = (id, state, attributes = {}) => ({ entity_id: id, state: String(state), last_updated: "1", last_changed: "1", attributes });
const states = {
  [ids.flow_sites]: st(ids.flow_sites, 6, homeAttrs),
  [ids.data_usage]: st(ids.data_usage, 3.42, { ...homeAttrs, last_fetch_ok: true, requests: 118, errors: {}, disabled_data_sets: [] }),
  [ids.average_speed]: st(ids.average_speed, 72, { unit_of_measurement: "km/h" }),
  [ids.lowest_speed]: st(ids.lowest_speed, 24, { unit_of_measurement: "km/h" }),
  [ids.total_flow]: st(ids.total_flow, 12020, { unit_of_measurement: "fordon/h" }),
  [ids.road_condition]: st(ids.road_condition, "very_difficult", { state_text: sv ? "Mycket besvärligt" : "Very difficult",
    warnings: ["Halka"], causes: ["Snöfall"] }),
};
window.hass = { language: lang, locale: { language: lang }, themes: { darkMode: true }, states,
  callWS: async (m) => m.type === "trafikverket_map/map_data" ? { entry_id: "E1", items }
    : m.type === "trafikverket_map/point_history" ? { items: hist }
    : m.type === "history/history_during_period" ? recorder(m.entity_ids) : {} };
window.demoItems = items;

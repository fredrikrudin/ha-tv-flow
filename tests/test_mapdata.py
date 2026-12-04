"""Map points (mapdata.py): shared by geo_location entities and the websocket API."""
import importlib.util
import os
import sys
import types
from datetime import datetime, timedelta, timezone

base = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "custom_components", "trafikverket_map")
pkg = types.ModuleType("tvm"); pkg.__path__ = [base]; sys.modules["tvm"] = pkg
for name in ("parser", "texts", "mapdata"):
    spec = importlib.util.spec_from_file_location(f"tvm.{name}", os.path.join(base, f"{name}.py"))
    mod = importlib.util.module_from_spec(spec); sys.modules[f"tvm.{name}"] = mod; spec.loader.exec_module(mod)
p, md = sys.modules["tvm.parser"], sys.modules["tvm.mapdata"]

now = datetime(2026, 11, 26, 20, 0, tzinfo=timezone.utc)
payload = {"RESPONSE": {"RESULT": [
    {"TrafficFlow": [
        {"SiteId": 1, "MeasurementTime": "2026-11-26T20:55:00+01:00", "VehicleType": "anyVehicle", "VehicleFlowRate": 600,
         "AverageVehicleSpeed": 85.0, "Geometry": {"WGS84": "POINT (16.18 61.72)"}},
        {"SiteId": 2, "MeasurementTime": "2026-11-26T20:55:00+01:00", "VehicleType": "anyVehicle", "VehicleFlowRate": 900,
         "AverageVehicleSpeed": 22.0, "Geometry": {"WGS84": "POINT (16.15 61.70)"}}]},
    {"RoadCondition": [
        {"Id": "RC1", "ConditionCode": 3, "Warning": ["Halka"], "RoadNumber": "Väg 83",
         "Geometry": {"WGS84": "LINESTRING (16.10 61.70, 16.12 61.71)"}},
        {"Id": "RC2", "ConditionCode": 1, "Geometry": {"WGS84": "LINESTRING (16.13 61.70, 16.14 61.71)"}}]},
    {"WeatherObservation": [
        {"Sample": "2026-11-26T20:50:00+01:00", "Measurepoint": {"Id": 7, "Name": "Edevågen", "Geometry": {"WGS84": "POINT (16.16 61.75)"}},
         "Air": {"Temperature": {"Value": -2.0}}}]},
    {"Situation": [{"Id": "S1", "Deviation": [{"MessageType": "Vägarbete", "Header": "Beläggning", "StartTime": "2026-11-20T07:00:00+01:00",
        "Geometry": {"Point": {"WGS84": "POINT (16.17 61.71)"}}}]}]},
]}}
order = ["TrafficFlow", "RoadCondition", "WeatherObservation", "Situation"]
data = p.parse_response(payload, order, (61.71, 16.17), 10, 30, timedelta(minutes=60), now)

pts = md.map_points(data, "sv")
by = {pt.key: pt for pt in pts}
assert set(by) == {"flow_1", "flow_2", "road_RC1", "road_RC2", "weather_id:7", "situation_S1:Vägarbete:0"}, set(by)
assert by["flow_1"].picture == "flow-fast" and by["flow_2"].picture == "flow-crawl"
assert by["road_RC1"].picture == "road-3" and by["weather_id:7"].picture == "weather"
assert by["situation_S1:Vägarbete:0"].picture == "event-roadworks"
assert by["flow_2"].name == "Trafikflöde 2" and md.map_points(data, "en")[1].name == "Traffic flow 2"
# every picture exists as a file
icons = os.path.join(base, "www", "icons")
assert all(os.path.exists(os.path.join(icons, f"{pt.picture}.svg")) for pt in pts)

# signature: stable for equal data, different when something changes
again = {pt.key: pt for pt in md.map_points(data, "sv")}
assert all(again[k].signature() == by[k].signature() for k in by)
data.flow_sites[0].average_speed = 40.0
assert {pt.key: pt for pt in md.map_points(data, "sv")}["flow_1"].signature() != by["flow_1"].signature()

# websocket payload looks like a state object
pl = md.point_payload(by["flow_2"], "E1", None)
assert pl["entity_id"] == "trafikverket_map.flow_2" and pl["attributes"]["tv_type"] == "flow"
assert pl["attributes"]["config_entry_id"] == "E1" and pl["attributes"]["latitude"] == by["flow_2"].latitude
assert md.point_payload(by["flow_2"], "E1", "geo_location.trafikflode_2")["entity_id"] == "geo_location.trafikflode_2"

# dashboard lists
slow = md.slowest_sites(data)
assert [s["site_id"] for s in slow] == [2, 1] and slow[0]["average_speed"] == 22.0
roads = md.difficult_roads(data)
assert len(roads) == 1 and roads[0]["road_number"] == "Väg 83" and roads[0]["warning"] == "Halka"

# nearby sites (one SiteId per direction/lane at the same gantry) become one map point
rec = lambda sid, lon, lat, speed, flow, side: {"SiteId": sid, "MeasurementTime": "2026-11-26T20:55:00+01:00",
    "VehicleType": "anyVehicle", "VehicleFlowRate": flow, "AverageVehicleSpeed": speed, "MeasurementSide": side,
    "SpecificLane": "lane1", "Geometry": {"WGS84": f"POINT ({lon} {lat})"}}
gantry = {"RESPONSE": {"RESULT": [{"TrafficFlow": [
    rec(11, 16.1800, 61.7200, 80.0, 300, "northBound"), rec(12, 16.1801, 61.7201, 70.0, 100, "northBound"),
    rec(13, 16.1803, 61.7199, 90.0, 300, "southBound"), rec(14, 16.1802, 61.7202, 60.0, 300, "southBound"),
    rec(20, 16.2500, 61.7000, 50.0, 200, "eastBound")]}]}}
gd = p.parse_response(gantry, ["TrafficFlow"], (61.71, 16.17), 10, 30, timedelta(minutes=60), now)
assert len(gd.flow_sites) == 5
merged = md.merge_flow_sites(gd.flow_sites)
assert len(merged) == 2, merged
g = next(s for s in merged if s.site_id == 11)
assert g.site_ids == [11, 12, 13, 14] and g.total_flow == 1000 and g.min_speed == 60.0
assert g.average_speed == round((80*300 + 70*100 + 90*300 + 60*300) / 1000, 1)
assert len(g.lanes) == 4 and {l["site_id"] for l in g.lanes} == {11, 12, 13, 14}
gp = {pt.key: pt for pt in md.map_points(gd, "en")}
assert set(gp) == {"flow_11", "flow_20"}, set(gp)
assert gp["flow_11"].name.endswith("11 +3") and gp["flow_11"].attributes["site_ids"] == [11, 12, 13, 14]
assert gp["flow_20"].attributes["site_ids"] == [20] and gp["flow_20"].name.endswith("20")
assert [s["label"] for s in md.slowest_sites(gd)] == ["20", "11 +3"]

# in-memory speed history (deduplicated per measurement, pruned after 24 h)
h = md.SpeedHistory()
h.add(gd, now); h.add(gd, now)
assert len(h.get("flow_11")) == 1 and h.get("flow_11")[0]["flow"] == 1000
later = p.parse_response({"RESPONSE": {"RESULT": [{"TrafficFlow": [
    {**rec(11, 16.18, 61.72, 40.0, 500, "northBound"), "MeasurementTime": "2026-11-26T21:00:00+01:00"}]}]}},
    ["TrafficFlow"], (61.71, 16.17), 10, 30, timedelta(minutes=60), now)
h.add(later, now)
assert [x["speed"] for x in h.get("flow_11")] == [g.average_speed, 40.0]
h.add(None, now + timedelta(hours=25))
assert h.get("flow_11") == [] and h.get("nope") == []
assert md.point_payload(gp["flow_11"], "E1", None)["attributes"]["tv_key"] == "flow_11"
# stored history: dump -> JSON -> restore keeps recent points and skips old/broken rows
import json as _json
h2 = md.SpeedHistory(); h2.add(gd, now); h2.add(later, now)
stored = _json.loads(_json.dumps(h2.dump()))
stored["flow_99"] = [["not a date", 1, 2, 3], [None]]
h3 = md.SpeedHistory(); h3.restore(stored, now)
assert h3.get("flow_11") == h2.get("flow_11") and h3.get("flow_99") == []
h4 = md.SpeedHistory(); h4.restore(stored, now + timedelta(hours=25))
assert h4.get("flow_11") == []
h3.restore("garbage", now)
print("MAPDATA OK")

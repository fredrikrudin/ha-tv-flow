"""Road and place names for measurement sites (no Home Assistant needed)."""
import importlib.util, os, sys, types
from datetime import datetime, timedelta, timezone

base = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "custom_components", "trafikverket_map")
pkg = types.ModuleType("tvm"); pkg.__path__ = [base]; sys.modules["tvm"] = pkg
for name in ("parser", "texts", "sitenames", "mapdata"):
    spec = importlib.util.spec_from_file_location(f"tvm.{name}", f"{base}/{name}.py")
    mod = importlib.util.module_from_spec(spec); sys.modules[f"tvm.{name}"] = mod; spec.loader.exec_module(mod)
p, sn, md = sys.modules["tvm.parser"], sys.modules["tvm.sitenames"], sys.modules["tvm.mapdata"]

# road formatting
assert sn.format_road("E 4", "Norrortsleden") == "E4"
assert sn.format_road("E 4;E 20", None) == "E4/E20"
assert sn.format_road("267", "Rotebroleden") == "Väg 267"
assert sn.format_road(None, "Sollentunavägen") == "Sollentunavägen"
assert sn.format_road(None, " ") is None
assert sn.format_road("E 4", None) == "E4"

# Nominatim answers
motorway = {"category": "highway", "type": "motorway", "name": "", "namedetails": {"ref": "E 4"},
            "address": {"road": "E4", "suburb": "Runby", "town": "Upplands Väsby", "municipality": "Upplands Väsby kommun"}}
assert sn.parse_reverse(motorway) == {"road": "E4", "street": None, "place": "Runby"}
street = {"category": "highway", "namedetails": {"name": "Kanalvägen"}, "address": {"road": "Kanalvägen", "town": "Upplands Väsby"}}
assert sn.parse_reverse(street) == {"road": None, "street": "Kanalvägen", "place": "Upplands Väsby"}
building = {"category": "building", "namedetails": {"ref": "12"}, "address": {"road": "Storgatan", "municipality": "Ljusdals kommun"}}
assert sn.parse_reverse(building) == {"road": None, "street": "Storgatan", "place": "Ljusdals"}  # only " kommun" is removed
assert sn.parse_reverse({"error": "Unable to geocode"}) is None and sn.parse_reverse(None) is None

# store: missing / set / failed / restore
names = sn.SiteNames()
assert names.missing([(59.5, 17.9), (59.50001, 17.90001), (59.6, 17.9)]) == [(59.5, 17.9), (59.6, 17.9)]
names.set(59.5, 17.9, {"road": "E4", "place": "Upplands Väsby"})
names.set(59.6, 17.9, None)
assert names.missing([(59.5, 17.9), (59.6, 17.9)]) == []
again = sn.SiteNames(); again.restore(names.dump())
assert again.lookup(59.50002, 17.89998) == {"road": "E4", "street": None, "place": "Upplands Väsby"}
assert again.missing([(59.6, 17.9)]) == [(59.6, 17.9)]  # failures are not stored
again.restore("garbage")

# road number from the nearest road condition section, and naming in map points
now = datetime.now(timezone.utc)
iso = (now - timedelta(minutes=3)).isoformat()
rec = lambda sid, lon, lat: {"SiteId": sid, "MeasurementTime": iso, "VehicleType": "anyVehicle", "VehicleFlowRate": 900,
    "AverageVehicleSpeed": 95.0, "MeasurementSide": "northBound", "SpecificLane": "lane1",
    "Geometry": {"WGS84": f"POINT ({lon} {lat})"}}
payload = {"RESPONSE": {"RESULT": [
    {"TrafficFlow": [rec(1703, 17.9000, 59.5000), rec(1824, 17.9500, 59.5500), rec(1900, 18.2000, 59.4000)]},
    {"RoadCondition": [{"Id": "R1", "ConditionCode": 1, "RoadNumber": "E4",
                        "Geometry": {"WGS84": "LINESTRING (17.8990 59.4950, 17.9010 59.5050, 17.9505 59.5500)"}}]},
]}}
data = p.parse_response(payload, ["TrafficFlow", "RoadCondition"], (59.52, 17.92), 20, 30, timedelta(minutes=60), now)
assert sn.nearest_road_number(59.5, 17.9, data.road_conditions) == "E4"
assert sn.nearest_road_number(59.4, 18.2, data.road_conditions) is None

pts = {pt.key: pt for pt in md.map_points(data, "sv", names)}
a = pts["flow_1703"].attributes
assert a["location"] == "E4 Upplands Väsby" and a["road"] == "E4" and a["place"] == "Upplands Väsby"
assert pts["flow_1703"].name == "Trafikflöde E4 Upplands Väsby (1703)"
assert pts["flow_1824"].attributes["location"] == "E4" and pts["flow_1824"].attributes["place"] is None  # road only
assert pts["flow_1900"].attributes["location"] is None and pts["flow_1900"].name == "Trafikflöde 1900"
assert md.map_points(data, "en", None)[0].name.startswith("Traffic flow")
slow = md.slowest_sites(data, names=names)
assert {s["site_id"]: s["location"] for s in slow}[1703] == "E4 Upplands Väsby"
# a site named only by a street (ramp) next to an E4 section reads "E4 <place>"
ramp = sn.SiteNames(); ramp.set(59.5, 17.9, {"road": None, "street": "Trafikplats Breddenvägen", "place": "Upplands Väsby"})
assert sn.site_location(59.5, 17.9, ramp, data.road_conditions)["label"] == "E4 Upplands Väsby"
assert sn.site_location(59.4, 18.2, sn.SiteNames(), [])["label"] is None
far = sn.SiteNames(); far.set(59.4, 18.2, {"road": None, "street": "Värmdövägen", "place": "Nacka"})
assert sn.site_location(59.4, 18.2, far, data.road_conditions)["label"] == "Värmdövägen Nacka"
print("SITENAMES OK")

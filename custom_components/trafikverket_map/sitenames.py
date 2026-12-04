"""Road and place names for measurement sites.

Trafikverket's TrafficFlow data has no road number or place name, only a position.
Names come from OpenStreetMap (Nominatim reverse geocoding, once per site and
stored for good – sites do not move) and, until then or as a fallback, the road
number of the nearest road condition section. Pure module: no Home Assistant imports.
"""

from __future__ import annotations

import math
import re
from typing import Any

# A site position rounded to ~10 m identifies it in the stored names.
_KEY_DECIMALS = 4

# Address fields from Nominatim, most local first.
_PLACE_FIELDS = ("hamlet", "village", "suburb", "quarter", "neighbourhood", "town", "city_district",
                 "city", "municipality")

# Road condition sections closer than this (km) give a site its road number.
ROAD_MATCH_KM = 0.3


def site_key(lat: float, lon: float) -> str:
    return f"{round(lat, _KEY_DECIMALS)},{round(lon, _KEY_DECIMALS)}"


def format_road(ref: str | None, name: str | None) -> str | None:
    """'E 4' → 'E4', '267' → 'Väg 267', 'E 4;E 20' → 'E4/E20'; else the road's name."""
    if ref:
        parts = []
        for part in re.split(r"[;,]", ref):
            part = re.sub(r"^([A-Za-zÅÄÖåäö]+)\s+(\d+)$", r"\1\2", part.strip())
            if part:
                parts.append(f"Väg {part}" if part.isdigit() else part)
        if parts:
            return "/".join(dict.fromkeys(parts))
    return name.strip() if name and name.strip() else None


def parse_reverse(item: Any) -> dict[str, str | None] | None:
    """Road and place from a Nominatim reverse (jsonv2, addressdetails, namedetails) answer."""
    if not isinstance(item, dict) or "error" in item:
        return None
    address = item.get("address") or {}
    names = item.get("namedetails") or {}
    # The ref is on the road object itself (namedetails) when the hit is a road.
    is_road = item.get("category") == "highway" or item.get("class") == "highway"
    ref = format_road(names.get("ref"), None) if is_road else None
    street = (address.get("road") or "").strip() or None
    place = next((address[f] for f in _PLACE_FIELDS if address.get(f)), None)
    if place and place.endswith(" kommun"):
        place = place[: -len(" kommun")]
    # "road" is a road number (E4, Väg 267); "street" a name (Kanalvägen).
    return {"road": ref, "street": street if street != ref else None, "place": place}


class SiteNames:
    """Known names per site position (loaded from and saved to Home Assistant's storage)."""

    def __init__(self) -> None:
        self.names: dict[str, dict[str, str | None]] = {}
        # Positions that gave nothing (not stored; tried again after a restart).
        self.failed: set[str] = set()

    def lookup(self, lat: float, lon: float) -> dict[str, str | None] | None:
        return self.names.get(site_key(lat, lon))

    def missing(self, positions: list[tuple[float, float]]) -> list[tuple[float, float]]:
        out, seen = [], set()
        for lat, lon in positions:
            key = site_key(lat, lon)
            if key not in self.names and key not in self.failed and key not in seen:
                seen.add(key)
                out.append((lat, lon))
        return out

    def set(self, lat: float, lon: float, value: dict[str, str | None] | None) -> None:
        key = site_key(lat, lon)
        if value and (value.get("road") or value.get("street") or value.get("place")):
            self.names[key] = {k: value.get(k) for k in ("road", "street", "place")}
        else:
            self.failed.add(key)

    def dump(self) -> dict[str, Any]:
        return dict(self.names)

    def restore(self, stored: Any) -> None:
        if isinstance(stored, dict):
            for key, value in stored.items():
                if isinstance(value, dict):
                    self.names[str(key)] = {k: value.get(k) for k in ("road", "street", "place")}


def _segment_km(lat: float, lon: float, a: list[float], b: list[float]) -> float:
    """Distance from a point to a segment (equirectangular – fine for a few km)."""
    kx = 111.32 * math.cos(math.radians(lat))
    ky = 110.57
    ax, ay = (a[1] - lon) * kx, (a[0] - lat) * ky
    bx, by = (b[1] - lon) * kx, (b[0] - lat) * ky
    dx, dy = bx - ax, by - ay
    length2 = dx * dx + dy * dy
    t = 0.0 if length2 == 0 else max(0.0, min(1.0, -(ax * dx + ay * dy) / length2))
    return math.hypot(ax + t * dx, ay + t * dy)


def nearest_road_number(lat: float, lon: float, roads: list[Any], max_km: float = ROAD_MATCH_KM) -> str | None:
    """Road number of the closest road condition section within max_km."""
    best, best_km = None, max_km
    for road in roads:
        if not getattr(road, "road_number", None):
            continue
        lines = road.lines or [[[road.latitude, road.longitude]]]
        for line in lines:
            pts = line if len(line) > 1 else line * 2
            for a, b in zip(pts, pts[1:]):
                d = _segment_km(lat, lon, a, b)
                if d <= best_km:
                    best, best_km = road.road_number, d
    return best


def site_location(lat: float, lon: float, names: SiteNames | None, roads: list[Any]) -> dict[str, str | None]:
    """{'road', 'place', 'label'} for a site, e.g. label 'E4 Upplands Väsby'."""
    known = (names.lookup(lat, lon) if names else None) or {}
    # Road number from OpenStreetMap, else from the nearest road condition section,
    # else the street name (a site on a ramp should still read "E4 …").
    road = known.get("road") or nearest_road_number(lat, lon, roads) or known.get("street")
    place = known.get("place")
    label = " ".join(p for p in (road, place) if p) or None
    return {"road": road, "place": place, "label": label}

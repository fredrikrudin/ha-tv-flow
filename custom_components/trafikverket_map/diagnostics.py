"""Diagnostics download (Settings → Devices & services → … → Download diagnostics).

Meant to be attached to bug reports: the API key and the home position are removed.
"""

from __future__ import annotations

from dataclasses import asdict
from typing import Any

from homeassistant.components.diagnostics import async_redact_data
from homeassistant.const import CONF_API_KEY, CONF_LATITUDE, CONF_LONGITUDE
from homeassistant.core import HomeAssistant

from . import TrafikverketConfigEntry

TO_REDACT = {CONF_API_KEY, CONF_LATITUDE, CONF_LONGITUDE, "latitude", "longitude"}


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant, entry: TrafikverketConfigEntry
) -> dict[str, Any]:
    coordinator = entry.runtime_data
    client = coordinator.client
    data = coordinator.data
    return {
        "entry": {
            "data": async_redact_data(dict(entry.data), TO_REDACT),
            "options": async_redact_data(dict(entry.options), TO_REDACT),
        },
        "settings": async_redact_data(asdict(coordinator.settings), TO_REDACT),
        "last_update_success": coordinator.last_update_success,
        "last_success": coordinator.last_success.isoformat() if coordinator.last_success else None,
        "last_error": None if coordinator.last_exception is None else str(coordinator.last_exception),
        "requests": coordinator.request_count,
        "total_bytes": coordinator.total_bytes,
        "client": {
            "rejected_fields": sorted(client.rejected_fields),
            "fetched_without_field_list": sorted(client.full_objects),
            "paused_data_sets": dict(client.disabled_objects),
            "schema_overrides": dict(client.schema_overrides),
        },
        "data": None if data is None else {
            "fetched_at": data.fetched_at.isoformat() if data.fetched_at else None,
            "response_bytes": data.response_bytes,
            "raw_counts": data.raw_counts,
            "errors": data.errors,
            "flow_sites": len(data.flow_sites),
            "road_conditions": len(data.road_conditions),
            "weather_stations": len(data.weather_stations),
            "situations": len(data.situations),
            "message_types": sorted({s.message_type or "?" for s in data.situations}),
        },
        "map_points": len(coordinator.points("en")),
        "geo_location_entities": len(coordinator.geo_entity_ids()),
        "speed_history_series": len(coordinator.speed_history.dump()),
    }

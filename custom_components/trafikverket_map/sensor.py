"""Summary sensors for Trafikverket Trafikkarta."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.const import (
    DEGREE,
    PERCENTAGE,
    EntityCategory,
    UnitOfInformation,
    UnitOfLength,
    UnitOfPrecipitationDepth,
    UnitOfSpeed,
    UnitOfTemperature,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.event import async_call_later
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from . import TrafikverketConfigEntry
from .const import ATTRIBUTION, DOMAIN, NAME
from .coordinator import TrafikverketCoordinator
from .mapdata import difficult_roads, slowest_sites
from .parser import TrafikverketData
from .texts import (
    PRECIPITATION_KEYS,
    ROAD_CONDITION_KEYS,
    ROAD_CONDITION_NO_DATA,
    TEXTS,
    language,
    precipitation_text,
)


def _avg_speed(d: TrafikverketData) -> float | None:
    pairs = [(s.average_speed, max(s.total_flow, 1)) for s in d.flow_sites if s.average_speed]
    if not pairs:
        return None
    return round(sum(v * w for v, w in pairs) / sum(w for _, w in pairs), 1)


def _min_speed(d: TrafikverketData) -> float | None:
    speeds = [s.average_speed for s in d.flow_sites if s.average_speed]
    return min(speeds) if speeds else None


def _worst_code(d: TrafikverketData) -> int | None:
    codes = [r.code for r in d.road_conditions if r.code]
    return max(codes) if codes else None


def _w(attr: str) -> Callable[[TrafikverketData], Any]:
    def fn(d: TrafikverketData) -> Any:
        w = d.nearest_weather
        return getattr(w, attr) if w else None
    return fn


@dataclass(frozen=True, kw_only=True)
class TvSensorDescription(SensorEntityDescription):
    value_fn: Callable[[TrafikverketData], Any]
    group: str = "flow"  # flow | road | weather | meta


SENSORS: tuple[TvSensorDescription, ...] = (
    TvSensorDescription(
        key="flow_sites", translation_key="flow_sites", icon="mdi:map-marker-multiple",
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=lambda d: len(d.flow_sites),
    ),
    TvSensorDescription(
        key="total_flow", translation_key="total_flow", icon="mdi:car-multiple",
        native_unit_of_measurement="fordon/h", state_class=SensorStateClass.MEASUREMENT,
        value_fn=lambda d: sum(s.total_flow for s in d.flow_sites) if d.flow_sites else None,
    ),
    TvSensorDescription(
        key="average_speed", translation_key="average_speed", icon="mdi:speedometer",
        device_class=SensorDeviceClass.SPEED, native_unit_of_measurement=UnitOfSpeed.KILOMETERS_PER_HOUR,
        state_class=SensorStateClass.MEASUREMENT, value_fn=_avg_speed,
    ),
    TvSensorDescription(
        key="lowest_speed", translation_key="lowest_speed", icon="mdi:speedometer-slow",
        device_class=SensorDeviceClass.SPEED, native_unit_of_measurement=UnitOfSpeed.KILOMETERS_PER_HOUR,
        state_class=SensorStateClass.MEASUREMENT, value_fn=_min_speed,
    ),
    TvSensorDescription(
        key="road_condition", translation_key="road_condition", icon="mdi:road-variant",
        # Enum: the state is a key, Home Assistant shows it translated (see translations/*.json)
        device_class=SensorDeviceClass.ENUM,
        options=[*ROAD_CONDITION_KEYS.values(), ROAD_CONDITION_NO_DATA],
        group="road",
        value_fn=lambda d: (ROAD_CONDITION_KEYS.get(_worst_code(d) or 1, "normal")
                            if d.road_conditions else ROAD_CONDITION_NO_DATA),
    ),
    TvSensorDescription(
        key="road_condition_count", translation_key="road_condition_count", icon="mdi:alert-outline",
        group="road", state_class=SensorStateClass.MEASUREMENT,
        value_fn=lambda d: len([r for r in d.road_conditions if (r.code or 1) > 1]),
    ),
    TvSensorDescription(
        key="incidents", translation_key="incidents", icon="mdi:alert-circle-outline",
        group="situation", state_class=SensorStateClass.MEASUREMENT,
        value_fn=lambda d: len(d.warnings),
    ),
    TvSensorDescription(
        key="accidents", translation_key="accidents", icon="mdi:car-emergency",
        group="situation", state_class=SensorStateClass.MEASUREMENT,
        value_fn=lambda d: len([s for s in d.situations if s.message_type == "Olycka"]),
    ),
    TvSensorDescription(
        key="road_works", translation_key="road_works", icon="mdi:account-hard-hat",
        group="situation", state_class=SensorStateClass.MEASUREMENT,
        value_fn=lambda d: len([s for s in d.situations if s.message_type == "Vägarbete"]),
    ),
    TvSensorDescription(
        key="air_temperature", translation_key="air_temperature", group="weather",
        device_class=SensorDeviceClass.TEMPERATURE, native_unit_of_measurement=UnitOfTemperature.CELSIUS,
        state_class=SensorStateClass.MEASUREMENT, value_fn=_w("air_temperature"),
    ),
    TvSensorDescription(
        key="surface_temperature", translation_key="surface_temperature", group="weather",
        icon="mdi:road", device_class=SensorDeviceClass.TEMPERATURE,
        native_unit_of_measurement=UnitOfTemperature.CELSIUS,
        state_class=SensorStateClass.MEASUREMENT, value_fn=_w("surface_temperature"),
    ),
    TvSensorDescription(
        key="humidity", translation_key="humidity", group="weather",
        device_class=SensorDeviceClass.HUMIDITY, native_unit_of_measurement=PERCENTAGE,
        state_class=SensorStateClass.MEASUREMENT, value_fn=_w("humidity"),
    ),
    TvSensorDescription(
        key="wind_speed", translation_key="wind_speed", group="weather",
        device_class=SensorDeviceClass.WIND_SPEED, native_unit_of_measurement=UnitOfSpeed.METERS_PER_SECOND,
        state_class=SensorStateClass.MEASUREMENT, value_fn=_w("wind_speed"),
    ),
    TvSensorDescription(
        key="wind_direction", translation_key="wind_direction", group="weather",
        icon="mdi:compass-outline", native_unit_of_measurement=DEGREE,
        value_fn=_w("wind_direction"),
    ),
    TvSensorDescription(
        key="precipitation", translation_key="precipitation", group="weather",
        device_class=SensorDeviceClass.ENUM, options=PRECIPITATION_KEYS,
        icon="mdi:weather-pouring",
        value_fn=lambda d: _w("precipitation")(d) if _w("precipitation")(d) in PRECIPITATION_KEYS else None,
    ),
    TvSensorDescription(
        key="precipitation_30min", translation_key="precipitation_30min", group="weather",
        device_class=SensorDeviceClass.PRECIPITATION,
        native_unit_of_measurement=UnitOfPrecipitationDepth.MILLIMETERS,
        state_class=SensorStateClass.MEASUREMENT, value_fn=_w("precipitation_30min"),
    ),
    TvSensorDescription(
        key="visibility", translation_key="visibility", group="weather", icon="mdi:eye",
        device_class=SensorDeviceClass.DISTANCE, native_unit_of_measurement=UnitOfLength.METERS,
        state_class=SensorStateClass.MEASUREMENT, value_fn=_w("visibility"),
    ),
    TvSensorDescription(
        key="grip", translation_key="grip", group="weather", icon="mdi:car-traction-control",
        state_class=SensorStateClass.MEASUREMENT, value_fn=_w("grip"),
    ),
    TvSensorDescription(
        key="response_size", translation_key="response_size", group="meta",
        entity_category=EntityCategory.DIAGNOSTIC, icon="mdi:download-network",
        device_class=SensorDeviceClass.DATA_SIZE, native_unit_of_measurement=UnitOfInformation.KILOBYTES,
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=lambda d: round(d.response_bytes / 1024, 1),
    ),
)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: TrafikverketConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up sensors for the enabled data sets."""
    coordinator = entry.runtime_data
    s = coordinator.settings
    enabled = {
        "flow": s.flow, "road": s.road, "weather": s.weather, "meta": True,
        "situation": s.situation,
    }
    entities: list[SensorEntity] = [
        TrafikverketSensor(coordinator, entry, desc) for desc in SENSORS if enabled[desc.group]
    ]
    entities.append(TrafikverketDataUsageSensor(coordinator, entry))
    async_add_entities(entities)

    # The "flow_sites" sensor lists the entity ids of its siblings for the
    # generated dashboard; refresh it once they are all registered.
    homes = [e for e in entities if isinstance(e, TrafikverketDataUsageSensor) or (
        getattr(e, "entity_description", None) and e.entity_description.key == "flow_sites")]

    @callback
    def _refresh(_now) -> None:
        for home in homes:
            if home.hass is not None:
                home.async_write_ha_state()

    entry.async_on_unload(async_call_later(hass, 5, _refresh))


class _Base(CoordinatorEntity[TrafikverketCoordinator], SensorEntity):
    _attr_has_entity_name = True
    _attr_attribution = ATTRIBUTION

    def __init__(self, coordinator: TrafikverketCoordinator, entry: TrafikverketConfigEntry) -> None:
        super().__init__(coordinator)
        self._entry = entry
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)},
            name=entry.title,
            manufacturer="Trafikverket",
            model=NAME,
            entry_type=DeviceEntryType.SERVICE,
            configuration_url="https://api.trafikinfo.trafikverket.se/",
        )

    @property
    def available(self) -> bool:
        # Keep the last values through a short outage at Trafikverket (see coordinator.data_fresh).
        return self.coordinator.data_fresh

    def _sibling_entity_ids(self) -> dict[str, str]:
        """Entity ids of this location's entities, for the generated dashboard."""
        reg = er.async_get(self.hass)
        eid = self._entry.entry_id
        out: dict[str, str] = {}
        for desc in SENSORS:
            if entity_id := reg.async_get_entity_id("sensor", DOMAIN, f"{eid}_{desc.key}"):
                out[desc.key] = entity_id
        if entity_id := reg.async_get_entity_id("sensor", DOMAIN, f"{eid}_data_usage"):
            out["data_usage"] = entity_id
        if entity_id := reg.async_get_entity_id("weather", DOMAIN, f"{eid}_weather"):
            out["weather"] = entity_id
        return out

    def _home_attributes(self) -> dict[str, Any]:
        """Home position and settings: what the cards and the dashboard need to find this location.

        On "flow_sites" and on the data usage sensor (which always exists, also
        when traffic flow is not fetched).
        """
        s = self.coordinator.settings
        return {
            "trafikverket_home": True,
            "config_entry_id": self._entry.entry_id,
            "home_latitude": s.latitude,
            "home_longitude": s.longitude,
            "radius_km": s.radius_km,
            "weather_radius_km": s.weather_radius_km,
            "scan_interval_min": s.scan_interval_min,
            "map_style": s.map_style,
            "dashboard_sections": list(s.dashboard_sections),
            "map_height": s.map_height,
            "map_zoom_margin_km": s.map_zoom_margin_km,
            "show_road_works": s.show_road_works,
            "event_marker_style": s.event_marker_style,
            "map_entities": s.map_entities,
            "entity_ids": self._sibling_entity_ids(),
        }

    # Home metadata is not history worth keeping.
    _unrecorded_attributes = frozenset({
        "trafikverket_home", "config_entry_id", "home_latitude", "home_longitude",
        "radius_km", "weather_radius_km", "scan_interval_min", "map_style",
        "dashboard_sections", "map_height", "map_zoom_margin_km", "entity_ids",
        "show_road_works", "event_marker_style", "map_entities",
    })


class TrafikverketSensor(_Base):
    """A summary value computed from the latest data."""

    entity_description: TvSensorDescription
    # Dashboard/map metadata on the "flow_sites" sensor is not history worth keeping.
    _unrecorded_attributes = frozenset({
        "trafikverket_home", "config_entry_id", "home_latitude", "home_longitude",
        "radius_km", "weather_radius_km", "scan_interval_min", "map_style",
        "dashboard_sections", "map_height", "map_zoom_margin_km", "entity_ids",
        "show_road_works", "event_marker_style", "map_entities", "slowest_sites", "difficult_roads",
    })

    def __init__(self, coordinator, entry, description: TvSensorDescription) -> None:
        super().__init__(coordinator, entry)
        self.entity_description = description
        self._attr_unique_id = f"{entry.entry_id}_{description.key}"
        # Stable, language independent entity ids (HA adds _2, _3 … for more locations)
        self.entity_id = f"sensor.tv_flow_{description.key}"

    @property
    def available(self) -> bool:
        # The "flow_sites" sensor carries the home position and settings the cards
        # use to find this location: it must stay available (with its attributes)
        # even when Trafikverket cannot be reached; its value is then unknown.
        if self.entity_description.key == "flow_sites":
            return True
        return super().available

    @property
    def native_value(self) -> Any:
        if self.coordinator.data is None or not self.coordinator.data_fresh:
            return None
        return self.entity_description.value_fn(self.coordinator.data)

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        d = self.coordinator.data
        key = self.entity_description.key
        s = self.coordinator.settings
        if key == "flow_sites":
            return self._home_attributes()
        if self.entity_description.group == "weather" and d and d.nearest_weather:
            w = d.nearest_weather
            attrs: dict[str, Any] = {
                "station": w.name,
                "distance_km": w.distance_km,
                "sample": w.sample.isoformat() if w.sample else None,
            }
            if key == "precipitation":
                attrs["state_text"] = precipitation_text(language(self.hass), self.native_value)
            return attrs
        # Lists for dashboards – so they work without geo_location entities.
        if key == "lowest_speed" and d:
            return {"slowest_sites": slowest_sites(d, names=self.coordinator.site_names)}
        if key == "road_condition_count" and d:
            return {"difficult_roads": difficult_roads(d)}
        if key == "road_condition" and d:
            lang = language(self.hass)
            state = self.native_value or ROAD_CONDITION_NO_DATA
            return {
                # Ready-made text in Home Assistant's language, so cards and templates
                # do not depend on the frontend's translation of enum states.
                "state_text": TEXTS[lang]["road_condition"].get(state, state),
                # Individual values; Warning/Cause can hold several values per section.
                "warnings": sorted({w for r in d.road_conditions for w in r.warnings}),
                "causes": sorted({c for r in d.road_conditions for c in r.causes}),
            }
        return None


class TrafikverketDataUsageSensor(_Base):
    """Total downloaded data since Home Assistant start (helps tune interval/radius)."""

    _attr_translation_key = "data_usage"
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_icon = "mdi:counter"
    _attr_device_class = SensorDeviceClass.DATA_SIZE
    _attr_native_unit_of_measurement = UnitOfInformation.MEGABYTES
    _attr_state_class = SensorStateClass.TOTAL_INCREASING

    def __init__(self, coordinator, entry) -> None:
        super().__init__(coordinator, entry)
        self._attr_unique_id = f"{entry.entry_id}_data_usage"
        self.entity_id = "sensor.tv_flow_data_usage"

    @property
    def available(self) -> bool:
        # Always available: its attributes explain what goes wrong when fetches fail.
        return True

    @property
    def native_value(self) -> float:
        return round(self.coordinator.total_bytes / (1024 * 1024), 3)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        d = self.coordinator.data
        c = self.coordinator
        return {
            **self._home_attributes(),
            "last_fetch_ok": c.last_update_success,
            "last_success": c.last_success.isoformat() if c.last_success else None,
            "last_error": None if c.last_update_success or c.last_exception is None else str(c.last_exception),
            "requests": self.coordinator.request_count,
            "raw_counts": d.raw_counts if d else {},
            "errors": d.errors if d else {},
            "weather_stations": len(d.weather_stations) if d else 0,
            "situations": len(d.situations) if d else 0,
            "rejected_fields": sorted(self.coordinator.client.rejected_fields),
            "fetched_without_field_list": sorted(self.coordinator.client.full_objects),
            "disabled_data_sets": sorted(self.coordinator.client.disabled_objects),
            "schema_overrides": dict(self.coordinator.client.schema_overrides),
        }

"""Data update coordinator for Trafikverket Trafikkarta."""

from __future__ import annotations

import asyncio
from dataclasses import dataclass
from datetime import datetime, timedelta
import logging
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_API_KEY, CONF_LATITUDE, CONF_LONGITUDE
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.storage import Store
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

from .api import TrafikverketAuthError, TrafikverketClient, TrafikverketError
from .const import (
    CONF_ENABLE_FLOW,
    CONF_ENABLE_ROAD,
    CONF_EVENT_MARKER_STYLE,
    CONF_EXPERIMENTAL_EVENTS,
    CONF_SHOW_ROAD_WORKS,
    DEFAULT_EVENT_MARKER_STYLE,
    CONF_ENABLE_WEATHER,
    CONF_DASHBOARD_SECTIONS,
    CONF_MAP_ENTITIES,
    CONF_SITE_NAMES,
    CONF_MAP_HEIGHT,
    CONF_MAP_ZOOM_MARGIN,
    CONF_MAP_STYLE,
    CONF_MAX_AGE,
    CONF_MAX_OBJECTS,
    CONF_MINIMAL_FIELDS,
    CONF_RADIUS,
    CONF_SCAN_INTERVAL,
    CONF_WEATHER_RADIUS,
    DASHBOARD_SECTIONS,
    DEFAULT_MAP_HEIGHT,
    DEFAULT_MAP_ZOOM_MARGIN,
    DEFAULT_MAP_STYLE,
    DEFAULT_MAX_AGE_MIN,
    DEFAULT_MAX_OBJECTS,
    DEFAULT_RADIUS_KM,
    DEFAULT_SCAN_INTERVAL_MIN,
    DEFAULT_WEATHER_RADIUS_KM,
    DOMAIN,
)
from .mapdata import MAP_ENTITIES_ICONS, MAP_ENTITIES_MODES, MapPoint, SpeedHistory, map_points
from .geocode import async_reverse
from .mapdata import merge_flow_sites
from .parser import TrafikverketData
from .sitenames import SiteNames, parse_reverse

_LOGGER = logging.getLogger(__name__)

HISTORY_STORE_VERSION = 1
# Write the speed history at most this often (seconds); always on unload and shutdown.
HISTORY_SAVE_DELAY = 600


def history_store(hass: HomeAssistant, entry_id: str) -> Store:
    """Home Assistant storage for one location's speed history."""
    return Store(hass, HISTORY_STORE_VERSION, f"{DOMAIN}.speed_history.{entry_id}")


# Site names are shared by all locations and kept for good (sites do not move).
NAMES_STORE_KEY = f"{DOMAIN}.site_names"
# Nominatim's usage policy: at most one request per second, cache the results.
NAMES_REQUEST_INTERVAL_S = 1.1
NAMES_PER_RUN = 25


async def async_get_site_names(hass: HomeAssistant) -> SiteNames:
    """The shared site names, loaded from storage the first time."""
    shared = hass.data.setdefault(DOMAIN, {})
    if "site_names" not in shared:
        names = SiteNames()
        store = Store(hass, 1, NAMES_STORE_KEY)
        try:
            names.restore(await store.async_load())
        except Exception:  # noqa: BLE001 – a broken file must not stop the integration
            _LOGGER.warning("Could not read the stored site names; starting empty", exc_info=True)
        shared.setdefault("site_names", names)
        shared.setdefault("site_names_store", store)
        shared.setdefault("site_names_lock", asyncio.Lock())
    return shared["site_names"]


@dataclass(frozen=True)
class Settings:
    """Effective settings (options override data)."""

    latitude: float
    longitude: float
    radius_km: float
    weather_radius_km: float
    scan_interval_min: int
    flow: bool
    road: bool
    weather: bool
    situation: bool
    max_objects: int
    minimal_fields: bool
    max_age_min: int
    map_style: str
    dashboard_sections: tuple[str, ...]
    map_height: int
    map_zoom_margin_km: float
    show_road_works: bool
    event_marker_style: str
    map_entities: str
    site_names: bool

    @classmethod
    def from_entry(cls, hass: HomeAssistant, entry: ConfigEntry) -> Settings:
        def get(key: str, default: Any) -> Any:
            return entry.options.get(key, entry.data.get(key, default))

        return cls(
            latitude=float(get(CONF_LATITUDE, hass.config.latitude)),
            longitude=float(get(CONF_LONGITUDE, hass.config.longitude)),
            radius_km=float(get(CONF_RADIUS, DEFAULT_RADIUS_KM)),
            weather_radius_km=float(get(CONF_WEATHER_RADIUS, DEFAULT_WEATHER_RADIUS_KM)),
            scan_interval_min=int(get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL_MIN)),
            flow=bool(get(CONF_ENABLE_FLOW, True)),
            road=bool(get(CONF_ENABLE_ROAD, True)),
            weather=bool(get(CONF_ENABLE_WEATHER, True)),
            situation=bool(get(CONF_EXPERIMENTAL_EVENTS, False)),
            max_objects=int(get(CONF_MAX_OBJECTS, DEFAULT_MAX_OBJECTS)),
            minimal_fields=bool(get(CONF_MINIMAL_FIELDS, True)),
            max_age_min=int(get(CONF_MAX_AGE, DEFAULT_MAX_AGE_MIN)),
            map_style=str(get(CONF_MAP_STYLE, DEFAULT_MAP_STYLE)),
            dashboard_sections=tuple(
                s for s in get(CONF_DASHBOARD_SECTIONS, DASHBOARD_SECTIONS) if s in DASHBOARD_SECTIONS
            ) or tuple(DASHBOARD_SECTIONS),
            map_height=int(get(CONF_MAP_HEIGHT, DEFAULT_MAP_HEIGHT)),
            map_zoom_margin_km=float(get(CONF_MAP_ZOOM_MARGIN, DEFAULT_MAP_ZOOM_MARGIN)),
            show_road_works=bool(get(CONF_SHOW_ROAD_WORKS, True)),
            event_marker_style=str(get(CONF_EVENT_MARKER_STYLE, DEFAULT_EVENT_MARKER_STYLE)),
            map_entities=(
                str(get(CONF_MAP_ENTITIES, MAP_ENTITIES_ICONS))
                if get(CONF_MAP_ENTITIES, MAP_ENTITIES_ICONS) in MAP_ENTITIES_MODES else MAP_ENTITIES_ICONS
            ),
            site_names=bool(get(CONF_SITE_NAMES, True)),
        )


class TrafikverketCoordinator(DataUpdateCoordinator[TrafikverketData]):
    """Fetch all Trafikverket data in a single request per interval."""

    config_entry: ConfigEntry

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.settings = Settings.from_entry(hass, entry)
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=DOMAIN,
            update_interval=timedelta(minutes=self.settings.scan_interval_min),
        )
        self.client = TrafikverketClient(
            async_get_clientsession(hass), entry.data[CONF_API_KEY]
        )
        self.total_bytes = 0
        self.request_count = 0
        # Set by the geo_location platform: () -> {map point key: entity_id}
        self.geo_entity_ids = lambda: {}
        # Speed per flow map point, for the cards' details window (stored on disk).
        self.speed_history = SpeedHistory()
        self._history_store = history_store(hass, entry.entry_id)
        # Map points of the current data, built once per fetch and language.
        # (data object, language, points); holds the data object so the identity check is safe.
        self._points_cache: tuple[TrafikverketData | None, str, list[MapPoint]] | None = None
        # Road and place per site (set in async_setup_entry when the setting is on).
        self.site_names: SiteNames | None = None
        self._naming = False
        # When the last successful fetch finished (for the grace period below).
        self.last_success: datetime | None = None

    @property
    def data_fresh(self) -> bool:
        """True while the latest data is usable.

        A failed fetch (Trafikverket busy, a network hiccup) does not make the
        entities unavailable at once: the last data stays for three fetch
        intervals, at least 15 minutes.
        """
        if self.data is None or self.last_success is None:
            return False
        if self.last_update_success:
            return True
        grace = max(3 * self.settings.scan_interval_min, 15)
        return dt_util.utcnow() - self.last_success < timedelta(minutes=grace)

    def points(self, lang: str) -> list[MapPoint]:
        """Map points for the current data (shared by entities, sensors and websocket)."""
        data = self.data
        cache = self._points_cache
        if cache is None or cache[0] is not data or cache[1] != lang:
            cache = self._points_cache = (data, lang, map_points(data, lang, self.site_names))
        return cache[2]

    async def async_restore_history(self) -> None:
        try:
            self.speed_history.restore(await self._history_store.async_load(), dt_util.utcnow())
        except Exception:  # noqa: BLE001 – a broken file must not stop the integration
            _LOGGER.warning("Could not read the stored speed history; starting empty", exc_info=True)

    async def async_save_history(self) -> None:
        await self._history_store.async_save(self.speed_history.dump())

    async def _async_update_data(self) -> TrafikverketData:
        s = self.settings
        try:
            data = await self.client.async_fetch(
                s.latitude,
                s.longitude,
                s.radius_km,
                s.weather_radius_km,
                flow=s.flow,
                road=s.road,
                weather=s.weather,
                situation=s.situation,
                limit=s.max_objects,
                minimal=s.minimal_fields,
                max_age=timedelta(minutes=s.max_age_min),
            )
        except TrafikverketAuthError as err:
            raise ConfigEntryAuthFailed(str(err)) from err
        except TrafikverketError as err:
            raise UpdateFailed(str(err)) from err
        self.total_bytes += data.response_bytes
        self.request_count += 1
        self.last_success = dt_util.utcnow()
        self.speed_history.add(data, self.last_success)
        self._history_store.async_delay_save(self.speed_history.dump, HISTORY_SAVE_DELAY)
        if self.site_names is not None and not self._naming:
            self._naming = True
            self.config_entry.async_create_background_task(
                self.hass, self._async_name_sites(data), f"{DOMAIN}_name_sites"
            )
        return data

    async def _async_name_sites(self, data: TrafikverketData) -> None:
        """Look up road and place for sites without a name (a few per fetch, politely)."""
        try:
            names = self.site_names
            shared = self.hass.data[DOMAIN]
            positions = [(s.latitude, s.longitude) for s in merge_flow_sites(data.flow_sites)]
            todo = names.missing(positions)[:NAMES_PER_RUN] if names else []
            if not todo:
                return
            session = async_get_clientsession(self.hass)
            added = 0
            async with shared["site_names_lock"]:
                for i, (lat, lon) in enumerate(todo):
                    if i:
                        await asyncio.sleep(NAMES_REQUEST_INTERVAL_S)
                    if names.lookup(lat, lon):  # named meanwhile by another location
                        continue
                    names.set(lat, lon, parse_reverse(await async_reverse(session, lat, lon)))
                    added += names.lookup(lat, lon) is not None
            _LOGGER.debug("Named %d of %d measurement sites", added, len(todo))
            if added:
                shared["site_names_store"].async_delay_save(names.dump, 10)
                # Show the names now instead of at the next fetch.
                self._points_cache = None
                self.async_update_listeners()
        finally:
            self._naming = False

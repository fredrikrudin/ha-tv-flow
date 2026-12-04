"""Trafikverket Trafikkarta – traffic flow, road conditions and road weather on a map."""

from __future__ import annotations

from pathlib import Path
import logging

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from .const import CARD_FILES, CARD_VERSION, DOMAIN, ICON_URL, LEAFLET_URL
from .coordinator import TrafikverketCoordinator, async_get_site_names
from .dashboard_notify import async_notify_dashboards_later

_LOGGER = logging.getLogger(__name__)

PLATFORMS: list[Platform] = [Platform.GEO_LOCATION, Platform.SENSOR, Platform.WEATHER]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

type TrafikverketConfigEntry = ConfigEntry[TrafikverketCoordinator]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the bundled Lovelace map card."""
    www = Path(__file__).parent / "www"
    # The cards first: nothing optional below may stop them from loading.
    await hass.http.async_register_static_paths([
        StaticPathConfig(f"/{DOMAIN}/{name}", str(www / name), False) for name in CARD_FILES
    ])
    for name in CARD_FILES:
        add_extra_js_url(hass, f"/{DOMAIN}/{name}?v={CARD_VERSION}")
    _LOGGER.debug("Registered the Lovelace cards %s", ", ".join(CARD_FILES))
    # Icons for "Map points in Home Assistant: Icons" (entity pictures) and the
    # bundled map library. Each on its own: the map card falls back to unpkg.com
    # for Leaflet, and nothing here may stop the cards above.
    for url, folder in ((ICON_URL, "icons"), (LEAFLET_URL, "leaflet")):
        try:
            await hass.http.async_register_static_paths([StaticPathConfig(url, str(www / folder), True)])
        except Exception:  # noqa: BLE001
            _LOGGER.exception("Could not register %s", url)
    # The cards fall back to the geo_location entities without the websocket API,
    # so a problem there must never stop the integration (and the cards) from loading.
    try:
        from .websocket import async_register as async_register_websocket

        async_register_websocket(hass)
    except Exception:  # noqa: BLE001
        _LOGGER.exception("Could not set up the websocket API for the cards")
    return True


async def async_setup_entry(hass: HomeAssistant, entry: TrafikverketConfigEntry) -> bool:
    """Set up from a config entry."""
    coordinator = TrafikverketCoordinator(hass, entry)
    if coordinator.settings.site_names:
        coordinator.site_names = await async_get_site_names(hass)
    await coordinator.async_restore_history()
    await coordinator.async_config_entry_first_refresh()
    entry.runtime_data = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_async_reload))
    return True


async def _async_reload(hass: HomeAssistant, entry: TrafikverketConfigEntry) -> None:
    """Reload when options change (radius, interval, dashboard …)."""
    await hass.config_entries.async_reload(entry.entry_id)
    # Generated dashboards are built when the page loads: tell open ones to refresh.
    hass.async_create_background_task(
        async_notify_dashboards_later(hass), f"{DOMAIN}_notify_dashboards"
    )


async def async_unload_entry(hass: HomeAssistant, entry: TrafikverketConfigEntry) -> bool:
    """Unload a config entry."""
    unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unloaded:
        # Keep the speed history across reloads (changed options) and restarts.
        await entry.runtime_data.async_save_history()
    return unloaded


async def async_remove_entry(hass: HomeAssistant, entry: TrafikverketConfigEntry) -> None:
    """Delete the stored speed history of a removed location."""
    from .coordinator import history_store

    await history_store(hass, entry.entry_id).async_remove()

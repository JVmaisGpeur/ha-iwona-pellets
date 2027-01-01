"""Home Assistant integration for Iwona Pellets stoves (P.W. KEY RK-2014K/KW).

The controller is reached through its RS485 Modbus port with an RS485 <-> WiFi /
Ethernet converter such as the Elfin EW11.
"""

from __future__ import annotations

from datetime import timedelta
from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.const import EVENT_HOMEASSISTANT_STOP, Platform
from homeassistant.core import Event, HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_track_time_interval
import homeassistant.helpers.config_validation as cv
from homeassistant.helpers.typing import ConfigType

from .const import DOMAIN, REGULATION_INTERVAL
from .coordinator import IwonaConfigEntry, IwonaCoordinator
from .regulation import NOTIFICATION_ID
from .services import async_register_services

CARD_VERSION = "16"  # bump when www/iwona-stove-card.js changes (cache busting)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

PLATFORMS: list[Platform] = [
    Platform.BINARY_SENSOR,
    Platform.BUTTON,
    Platform.IMAGE,
    Platform.NUMBER,
    Platform.SELECT,
    Platform.SENSOR,
    Platform.SWITCH,
]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the services and the stove card (served from the integration folder)."""
    async_register_services(hass)
    www = Path(__file__).parent / "www"
    await hass.http.async_register_static_paths(
        [StaticPathConfig(f"/{DOMAIN}", str(www), cache_headers=False)]
    )
    add_extra_js_url(hass, f"/{DOMAIN}/iwona-stove-card.js?v={CARD_VERSION}")
    return True


async def async_setup_entry(hass: HomeAssistant, entry: IwonaConfigEntry) -> bool:
    """Set up Iwona Pellets from a config entry."""
    coordinator = IwonaCoordinator(hass, entry)
    try:
        await coordinator.async_config_entry_first_refresh()
    except Exception:
        await coordinator.client.close()
        raise
    entry.runtime_data = coordinator
    _remove_old_entities(hass, entry)

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_async_options_updated))

    # rooms regulation of the hot-air distribution: first cycle now that the
    # entities have restored the user's choice, then every minute
    regulation = coordinator.regulation
    await regulation.async_start()
    entry.async_on_unload(
        async_track_time_interval(
            hass, regulation.async_cycle, timedelta(seconds=REGULATION_INTERVAL)
        )
    )

    async def _async_stop(_event: Event) -> None:
        await regulation.async_shutdown()

    entry.async_on_unload(hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, _async_stop))
    return True


def _remove_old_entities(hass: HomeAssistant, entry: IwonaConfigEntry) -> None:
    """Remove the trial selector of the stove's raw mode (replaced in 0.13.0)."""
    registry = er.async_get(hass)
    old = registry.async_get_entity_id("select", DOMAIN, f"{entry.entry_id}_turbine_mode")
    if old:
        registry.async_remove(old)


async def async_unload_entry(hass: HomeAssistant, entry: IwonaConfigEntry) -> bool:
    """Unload a config entry."""
    # give the fan back to the stove before the connection is closed (S1)
    await entry.runtime_data.regulation.async_shutdown()
    unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unloaded:
        await entry.runtime_data.client.close()
    return unloaded


async def async_remove_entry(hass: HomeAssistant, entry: IwonaConfigEntry) -> None:
    """Take away the notification of the rooms regulation with the integration."""
    from homeassistant.components import persistent_notification

    persistent_notification.async_dismiss(hass, NOTIFICATION_ID)


async def _async_options_updated(hass: HomeAssistant, entry: IwonaConfigEntry) -> None:
    """Reload the entry when the options change."""
    hass.config_entries.async_schedule_reload(entry.entry_id)

"""Hot-air distribution regulation from the temperature of other rooms.

The stove's own "auto" mode drives the hot-air distribution fan from the boiler
jacket temperature. This regulation puts the fan in manual mode (register 11001
= 2) and writes the manual speed (register 121) from the mean temperature of
room sensors chosen in the options, compared with a "rooms" setpoint.

The computation (``room_average``, ``target_speed``) is plain Python, tested
without Home Assistant; ``HotAirRegulation`` is the Home Assistant glue.

Safety rules: any failure gives the fan back to the stove (auto mode); a write
that the stove does not confirm turns the regulation off and creates a
persistent notification; only registers 11001 and 121 are written, the speed
always stays inside the limits read from the stove (never below 40 %).
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime
import logging
import time
from typing import TYPE_CHECKING, Any

from homeassistant.exceptions import HomeAssistantError
from homeassistant.util import dt as dt_util

from .const import (
    CONF_DEADBAND,
    CONF_MAX_GAP,
    CONF_MIN_SENSORS,
    CONF_RAMP,
    CONF_ROOM_SENSORS,
    CONF_ROOM_WEIGHTS,
    CONF_SENSOR_MAX_AGE,
    CONF_SPEED_MAX,
    CONF_SPEED_MIN,
    DEFAULT_DEADBAND,
    DEFAULT_MAX_GAP,
    DEFAULT_MIN_SENSORS,
    DEFAULT_RAMP,
    DEFAULT_ROOMS_TARGET,
    DEFAULT_SENSOR_MAX_AGE,
    DEFAULT_SPEED_MAX,
    DEFAULT_SPEED_MIN,
    DOMAIN,
    MIN_WRITE_INTERVAL,
)
from .registers import (
    HEATING_STATES,
    REG_BLOW_IN_FAN_POWER,
    REG_PROCESS_STATE,
    REG_TURBINE_MODE,
    REG_TURBINE_SPEED,
    TURBINE_MODE_AUTO,
    TURBINE_MODE_MANUAL,
    TURBINE_SPEED_STEP,
)

if TYPE_CHECKING:
    from .coordinator import IwonaCoordinator

_LOGGER = logging.getLogger(__name__)

# Values of the "regulation state" diagnostic sensor
STATE_ACTIVE = "active"
STATE_SENSOR_MISSING = "sensor_missing"
STATE_STOVE_OFF = "stove_off"
STATE_DISABLED = "disabled"
STATE_MODBUS_ERROR = "modbus_error"
REGULATION_STATES = (
    STATE_ACTIVE,
    STATE_SENSOR_MISSING,
    STATE_STOVE_OFF,
    STATE_DISABLED,
    STATE_MODBUS_ERROR,
)

# Values of the user-facing selector
CHOICE_AUTO = "auto"
CHOICE_ROOMS = "rooms"
CHOICES = (CHOICE_AUTO, CHOICE_ROOMS)

NOTIFICATION_ID = f"{DOMAIN}_hot_air_regulation"
_NOTIFICATION = {
    "fr": (
        "Régulation de la distribution d'air chaud désactivée",
        "Le poêle n'a pas confirmé l'écriture ({what}). La régulation pièces est "
        "désactivée et la distribution d'air chaud est rendue au poêle (Automatique). "
        "Vérifiez le niveau d'accès Modbus du poêle, puis choisissez à nouveau "
        "« Régulation pièces ».",
    ),
    "en": (
        "Hot-air distribution regulation turned off",
        "The stove did not confirm the write ({what}). The rooms regulation is turned "
        "off and the hot-air distribution is given back to the stove (automatic). "
        "Check the Modbus access level of the stove, then choose \"Rooms regulation\" "
        "again.",
    ),
}


class WriteNotConfirmed(HomeAssistantError):
    """The stove ignored a write or kept another value (read back)."""


@dataclass(frozen=True, slots=True)
class RegulationSettings:
    """Settings of the regulation, from the options of the entry."""

    sensors: tuple[str, ...] = ()
    weights: dict[str, float] = field(default_factory=dict)
    min_sensors: int = DEFAULT_MIN_SENSORS
    max_age_s: float = DEFAULT_SENSOR_MAX_AGE * 60
    max_gap: float = DEFAULT_MAX_GAP
    deadband: float = DEFAULT_DEADBAND
    speed_min: int = DEFAULT_SPEED_MIN
    speed_max: int = DEFAULT_SPEED_MAX
    ramp: int = DEFAULT_RAMP

    @classmethod
    def from_options(cls, options: dict[str, Any]) -> RegulationSettings:
        weights = {
            str(k): float(v)
            for k, v in (options.get(CONF_ROOM_WEIGHTS) or {}).items()
            if _is_number(v) and float(v) > 0
        }
        return cls(
            sensors=tuple(options.get(CONF_ROOM_SENSORS) or ()),
            weights=weights,
            min_sensors=max(1, int(options.get(CONF_MIN_SENSORS, DEFAULT_MIN_SENSORS))),
            max_age_s=float(options.get(CONF_SENSOR_MAX_AGE, DEFAULT_SENSOR_MAX_AGE)) * 60,
            max_gap=max(0.1, float(options.get(CONF_MAX_GAP, DEFAULT_MAX_GAP))),
            deadband=max(0.0, float(options.get(CONF_DEADBAND, DEFAULT_DEADBAND))),
            speed_min=int(options.get(CONF_SPEED_MIN, DEFAULT_SPEED_MIN)),
            speed_max=int(options.get(CONF_SPEED_MAX, DEFAULT_SPEED_MAX)),
            ramp=max(TURBINE_SPEED_STEP, int(options.get(CONF_RAMP, DEFAULT_RAMP))),
        )


def _is_number(value: Any) -> bool:
    try:
        float(value)
    except (TypeError, ValueError):
        return False
    return True


@dataclass(frozen=True, slots=True)
class Reading:
    """Value of one room sensor: ``value`` None when unknown or not a number."""

    entity_id: str
    value: float | None
    age_s: float


def room_average(
    readings: list[Reading], settings: RegulationSettings
) -> tuple[float | None, int]:
    """Weighted mean of the valid readings and the number of readings used.

    A reading is valid when it is a number and younger than the maximum age.
    The mean is None when fewer than ``min_sensors`` readings are valid.
    """
    total = weight_sum = 0.0
    used = 0
    for reading in readings:
        if reading.value is None or reading.age_s > settings.max_age_s:
            continue
        weight = settings.weights.get(reading.entity_id, 1.0)
        total += reading.value * weight
        weight_sum += weight
        used += 1
    if used < settings.min_sensors or weight_sum <= 0:
        return None, used
    return round(total / weight_sum, 2), used


def speed_bounds(
    stove_limits: tuple[int, int], settings: RegulationSettings
) -> tuple[int, int]:
    """Speed range allowed: the stove limits (221 / 321) narrowed by the options."""
    low = max(stove_limits[0], settings.speed_min)
    high = min(stove_limits[1], settings.speed_max)
    if high < low:  # inconsistent options: keep the stove limits
        low, high = stove_limits
    return low, high


def _round_step(value: float) -> int:
    return int(round(value / TURBINE_SPEED_STEP) * TURBINE_SPEED_STEP)


def target_speed(
    setpoint: float,
    average: float,
    current: float,
    bounds: tuple[int, int],
    settings: RegulationSettings,
) -> int:
    """Speed to write, from the gap between the setpoint and the rooms mean.

    gap = setpoint - mean. Within the dead band the speed does not change;
    gap <= 0 gives the minimum speed, gap >= max_gap the maximum, linear in
    between. The change is limited to the ramp per cycle, rounded to 5 % and
    kept inside the bounds.
    """
    low, high = bounds
    gap = setpoint - average
    if abs(gap) <= settings.deadband:
        wanted = current
    elif gap <= 0:
        wanted = low
    elif gap >= settings.max_gap:
        wanted = high
    else:
        wanted = low + (high - low) * gap / settings.max_gap
    limited = min(current + settings.ramp, max(current - settings.ramp, wanted))
    speed = _round_step(limited)
    # the step rounding must not cross the bounds (40..100 % by 5)
    low_step = low if low % TURBINE_SPEED_STEP == 0 else _round_step(low + 2.5)
    high_step = high if high % TURBINE_SPEED_STEP == 0 else _round_step(high - 2.5)
    return min(high_step, max(low_step, speed))


class HotAirRegulation:
    """Drive the hot-air distribution speed from room sensors (HA glue)."""

    def __init__(self, coordinator: IwonaCoordinator, options: dict[str, Any]) -> None:
        self.coordinator = coordinator
        self.settings = RegulationSettings.from_options(options)
        # restored by the selector and the setpoint entity
        self.enabled = False
        self.setpoint = DEFAULT_ROOMS_TARGET
        # results of the last cycle, shown by the diagnostic sensors
        self.state = STATE_DISABLED
        self.average: float | None = None
        self.sensors_used = 0
        self.requested: int | None = None
        self.last_reason: str | None = None
        self._last_speed_write: float | None = None
        self._lock = asyncio.Lock()
        self._listeners: list[Callable[[], None]] = []

    # ------------------------------------------------------------------ helpers
    @property
    def hass(self):
        return self.coordinator.hass

    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        """Call ``listener`` after each cycle; returns the function that removes it."""
        self._listeners.append(listener)

        def remove() -> None:
            if listener in self._listeners:
                self._listeners.remove(listener)

        return remove

    def _notify(self) -> None:
        for listener in list(self._listeners):
            listener()

    def _readings(self) -> list[Reading]:
        now: datetime = dt_util.utcnow()
        readings = []
        for entity_id in self.settings.sensors:
            state = self.hass.states.get(entity_id) if self.hass else None
            if state is None or not _is_number(state.state):
                readings.append(Reading(entity_id, None, 0))
                continue
            # last_reported moves even when a sensor reports the same value again
            seen = getattr(state, "last_reported", None) or state.last_updated
            readings.append(
                Reading(entity_id, float(state.state), (now - seen).total_seconds())
            )
        return readings

    # --------------------------------------------------------------- user input
    async def async_set_enabled(self, enabled: bool) -> None:
        """Choice of the user: rooms regulation (True) or the stove's auto mode."""
        self.enabled = enabled
        if enabled:
            await self.async_cycle()
        else:
            async with self._lock:
                self.state, self.requested = STATE_DISABLED, None
                await self._async_give_back("regulation turned off")
            self._notify()

    async def async_set_setpoint(self, value: float) -> None:
        self.setpoint = float(value)
        await self.async_cycle()

    # ------------------------------------------------------------------ cycles
    async def async_start(self) -> None:
        """First cycle once the entities are restored (S4 at Home Assistant start)."""
        data = self.coordinator.data or {}
        if not self.enabled and data.get(REG_TURBINE_MODE) == TURBINE_MODE_MANUAL:
            # manual mode left over without an active regulation
            async with self._lock:
                await self._async_give_back("no active regulation at start")
        await self.async_cycle()

    async def async_cycle(self, *_: Any) -> None:
        """One computation: average, decision, writes."""
        async with self._lock:
            try:
                await self._async_cycle()
            finally:
                self._notify()

    async def _async_cycle(self) -> None:
        self.average, self.sensors_used = room_average(self._readings(), self.settings)
        if not self.enabled:
            self.state, self.requested = STATE_DISABLED, None
            return
        data = self.coordinator.data
        if data is None or not self.coordinator.last_update_success:
            # no value can be trusted and no write can be done (S1: the stove
            # keeps its last mode; retried at the next cycle)
            self.state, self.requested = STATE_MODBUS_ERROR, None
            return
        if data.get(REG_PROCESS_STATE) not in HEATING_STATES:
            self.state, self.requested = STATE_STOVE_OFF, None
            await self._async_give_back("stove not heating")
            return
        if self.average is None:
            self.state, self.requested = STATE_SENSOR_MISSING, None
            await self._async_give_back("room sensors missing or too old")
            return

        manual = data.get(REG_TURBINE_MODE) == TURBINE_MODE_MANUAL
        written = data.get(REG_TURBINE_SPEED)
        # from auto, start from the speed the fan really has (register 17)
        current = written if manual else data.get(REG_BLOW_IN_FAN_POWER, written)
        if current is None:
            current = self.settings.speed_min
        bounds = speed_bounds(self.coordinator.turbine_speed_limits, self.settings)
        target = target_speed(self.setpoint, self.average, current, bounds, self.settings)
        self.requested = target
        self.state = STATE_ACTIVE
        try:
            if not manual:
                if target != written:
                    await self.coordinator.async_write_turbine(REG_TURBINE_SPEED, target)
                await self.coordinator.async_write_turbine(REG_TURBINE_MODE, TURBINE_MODE_MANUAL)
                self._last_speed_write = time.monotonic()
                _LOGGER.info(
                    "Rooms regulation on: manual mode, %s %% (rooms %.2f °C, setpoint %.1f °C)",
                    target, self.average, self.setpoint,
                )
            elif target != written and (
                self._last_speed_write is None
                or time.monotonic() - self._last_speed_write >= MIN_WRITE_INTERVAL
            ):
                await self.coordinator.async_write_turbine(REG_TURBINE_SPEED, target)
                self._last_speed_write = time.monotonic()
                _LOGGER.info(
                    "Rooms regulation: speed %s -> %s %% (rooms %.2f °C, setpoint %.1f °C)",
                    written, target, self.average, self.setpoint,
                )
        except WriteNotConfirmed as err:
            await self._async_write_refused(err)
        except HomeAssistantError as err:
            self.state = STATE_MODBUS_ERROR
            _LOGGER.warning("Rooms regulation: cannot write to the stove: %s", err)

    async def _async_give_back(self, reason: str) -> None:
        """Put the fan back in the stove's auto mode if it is in manual (S1)."""
        data = self.coordinator.data or {}
        if data.get(REG_TURBINE_MODE) != TURBINE_MODE_MANUAL:
            return
        try:
            await self.coordinator.async_write_turbine(REG_TURBINE_MODE, TURBINE_MODE_AUTO)
        except HomeAssistantError as err:
            _LOGGER.warning("Cannot give the hot-air distribution back to the stove: %s", err)
            return
        self.last_reason = reason
        _LOGGER.info("Hot-air distribution back to auto: %s", reason)

    async def _async_write_refused(self, err: WriteNotConfirmed) -> None:
        """S2: the stove did not confirm a write: regulation off, notification."""
        _LOGGER.warning("Rooms regulation turned off: %s", err)
        self.enabled = False
        self.state, self.requested = STATE_DISABLED, None
        await self._async_give_back("write not confirmed")
        if self.hass is None:
            return
        lang = (getattr(self.hass.config, "language", None) or "en")[:2]
        title, message = _NOTIFICATION.get(lang, _NOTIFICATION["en"])
        from homeassistant.components import persistent_notification

        persistent_notification.async_create(
            self.hass, message.format(what=err), title, NOTIFICATION_ID
        )

    async def async_shutdown(self) -> None:
        """Home Assistant stops or the entry is unloaded: auto mode (S1)."""
        if not self.enabled:
            return
        try:
            async with asyncio.timeout(5):
                async with self._lock:
                    await self._async_give_back("Home Assistant stops or reloads")
        except TimeoutError:
            _LOGGER.warning("Hot-air distribution: no answer from the stove before stopping")

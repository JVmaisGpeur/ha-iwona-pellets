"""Config flow for the Iwona Pellets integration."""

from __future__ import annotations

from contextlib import nullcontext
import logging
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.const import CONF_HOST, CONF_NAME, CONF_PORT
from homeassistant.core import callback
from homeassistant.helpers.selector import (
    EntitySelector,
    EntitySelectorConfig,
    NumberSelector,
    NumberSelectorConfig,
    NumberSelectorMode,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
)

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
    DEFAULT_SENSOR_MAX_AGE,
    DEFAULT_SPEED_MAX,
    DEFAULT_SPEED_MIN,
    CONF_FRAMING,
    CONF_SCAN_INTERVAL,
    CONF_SLAVE,
    CONF_START_COMMAND,
    CONF_SYNC_CLOCK,
    DEFAULT_NAME,
    DEFAULT_PORT,
    DEFAULT_SCAN_INTERVAL,
    DEFAULT_SLAVE,
    DEFAULT_START_COMMAND,
    DEFAULT_SYNC_CLOCK,
    DOMAIN,
    MAX_SCAN_INTERVAL,
    MIN_SCAN_INTERVAL,
    START_COMMANDS,
)
from .protocol import (
    FRAMING_RTU_OVER_TCP,
    FRAMINGS,
    ModbusClient,
    ModbusConnectionError,
    ModbusError,
    ModbusTimeout,
)
from .registers import BLOCK_STATES, to_address

_LOGGER = logging.getLogger(__name__)

_CONNECTION = {
    vol.Required(CONF_HOST): str,
    vol.Required(CONF_PORT, default=DEFAULT_PORT): vol.All(
        vol.Coerce(int), vol.Range(min=1, max=65535)
    ),
    vol.Required(CONF_SLAVE, default=DEFAULT_SLAVE): NumberSelector(
        NumberSelectorConfig(min=1, max=247, step=1, mode=NumberSelectorMode.BOX)
    ),
    vol.Required(CONF_FRAMING, default=FRAMING_RTU_OVER_TCP): SelectSelector(
        SelectSelectorConfig(
            options=list(FRAMINGS),
            translation_key="framing",
            mode=SelectSelectorMode.DROPDOWN,
        )
    ),
}
USER_SCHEMA = vol.Schema(
    {vol.Required(CONF_NAME, default=DEFAULT_NAME): str, **_CONNECTION}
)
RECONFIGURE_SCHEMA = vol.Schema(_CONNECTION)


async def _async_test_connection(data: dict[str, Any]) -> None:
    """Read the state registers once; raises a ModbusError on failure."""
    client = ModbusClient(
        data[CONF_HOST], data[CONF_PORT], data[CONF_SLAVE], data[CONF_FRAMING], timeout=4
    )
    try:
        await client.read_holding(to_address(BLOCK_STATES[0]), BLOCK_STATES[1])
    finally:
        await client.close()


async def _async_connection_error(data: dict[str, Any]) -> str | None:
    """Translation key of what prevents the stove from answering, None when it does."""
    try:
        await _async_test_connection(data)
    except ModbusConnectionError:
        return "cannot_connect"
    except ModbusTimeout:
        return "no_response"
    except ModbusError:
        return "invalid_response"
    except Exception:  # noqa: BLE001
        _LOGGER.exception("Unexpected error while testing the connection")
        return "unknown"
    return None


def _clean(user_input: dict[str, Any]) -> dict[str, Any]:
    return {
        **user_input,
        CONF_HOST: user_input[CONF_HOST].strip(),
        CONF_SLAVE: int(user_input[CONF_SLAVE]),  # the number box returns a float
        CONF_PORT: int(user_input[CONF_PORT]),
    }


def _unique_id(data: dict[str, Any]) -> str:
    return f"{data[CONF_HOST].lower()}:{data[CONF_PORT]}:{data[CONF_SLAVE]}"


class IwonaConfigFlow(ConfigFlow, domain=DOMAIN):
    """Handle the setup of a stove."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            user_input = _clean(user_input)
            await self.async_set_unique_id(_unique_id(user_input))
            self._abort_if_unique_id_configured()
            if error := await _async_connection_error(user_input):
                errors["base"] = error
            else:
                return self.async_create_entry(
                    title=user_input[CONF_NAME],
                    data={
                        CONF_HOST: user_input[CONF_HOST],
                        CONF_PORT: user_input[CONF_PORT],
                        CONF_SLAVE: user_input[CONF_SLAVE],
                        CONF_FRAMING: user_input[CONF_FRAMING],
                    },
                )
        return self.async_show_form(
            step_id="user",
            data_schema=self.add_suggested_values_to_schema(USER_SCHEMA, user_input),
            errors=errors,
        )

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Change the address of the converter without losing the entities."""
        entry = self._get_reconfigure_entry()
        errors: dict[str, str] = {}
        if user_input is not None:
            user_input = _clean(user_input)
            unique_id = _unique_id(user_input)
            if any(
                other.unique_id == unique_id and other.entry_id != entry.entry_id
                for other in self._async_current_entries()
            ):
                return self.async_abort(reason="already_configured")
            # two masters on the RS485 line would mix their answers: the polling
            # of the running stove waits while the new settings are tested
            running = getattr(entry, "runtime_data", None)
            async with running.client.paused() if running else nullcontext():
                error = await _async_connection_error(user_input)
            if error:
                errors["base"] = error
            else:
                self.hass.config_entries.async_update_entry(
                    entry, unique_id=unique_id, data={**entry.data, **user_input}
                )
                # a loaded entry is reloaded by its update listener; one that is
                # waiting for the stove has none yet
                if not entry.update_listeners:
                    self.hass.config_entries.async_schedule_reload(entry.entry_id)
                return self.async_abort(reason="reconfigure_successful")
        return self.async_show_form(
            step_id="reconfigure",
            data_schema=self.add_suggested_values_to_schema(
                RECONFIGURE_SCHEMA, user_input or dict(entry.data)
            ),
            errors=errors,
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> IwonaOptionsFlow:
        return IwonaOptionsFlow()


def _number(low: float, high: float, step: float, unit: str | None = None) -> NumberSelector:
    config: dict[str, Any] = {
        "min": low, "max": high, "step": step, "mode": NumberSelectorMode.BOX,
    }
    if unit:  # never pass unit_of_measurement=None (the form cannot be shown)
        config["unit_of_measurement"] = unit
    return NumberSelector(NumberSelectorConfig(**config))


class IwonaOptionsFlow(OptionsFlow):
    """Polling, start command, clock, and the rooms regulation of the hot air."""

    def __init__(self) -> None:
        self._options: dict[str, Any] = {}

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        options = {**self.config_entry.options}
        if user_input is not None:
            sensors = [str(e) for e in user_input.get(CONF_ROOM_SENSORS) or []]
            self._options = {
                CONF_SCAN_INTERVAL: int(user_input[CONF_SCAN_INTERVAL]),
                CONF_START_COMMAND: int(user_input[CONF_START_COMMAND]),
                CONF_SYNC_CLOCK: bool(user_input[CONF_SYNC_CLOCK]),
                CONF_ROOM_SENSORS: sensors,
                CONF_MIN_SENSORS: int(user_input[CONF_MIN_SENSORS]),
                CONF_SENSOR_MAX_AGE: int(user_input[CONF_SENSOR_MAX_AGE]),
                CONF_MAX_GAP: float(user_input[CONF_MAX_GAP]),
                CONF_DEADBAND: float(user_input[CONF_DEADBAND]),
                CONF_SPEED_MIN: int(user_input[CONF_SPEED_MIN]),
                CONF_SPEED_MAX: int(user_input[CONF_SPEED_MAX]),
                CONF_RAMP: int(user_input[CONF_RAMP]),
                CONF_ROOM_WEIGHTS: {
                    e: w for e, w in (options.get(CONF_ROOM_WEIGHTS) or {}).items()
                    if e in sensors
                },
            }
            if self._options[CONF_SPEED_MIN] >= self._options[CONF_SPEED_MAX]:
                errors["base"] = "speed_range"
            elif self._options[CONF_MIN_SENSORS] > max(1, len(sensors)):
                errors["base"] = "min_sensors"
            elif len(sensors) > 1:
                return await self.async_step_weights()
            else:
                self._options[CONF_ROOM_WEIGHTS] = {}
                return self.async_create_entry(data=self._options)
            options = {**options, **self._options}
        schema = vol.Schema(
            {
                vol.Required(
                    CONF_SCAN_INTERVAL,
                    default=options.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL),
                ): _number(MIN_SCAN_INTERVAL, MAX_SCAN_INTERVAL, 1, "s"),
                vol.Required(
                    CONF_START_COMMAND,
                    default=str(options.get(CONF_START_COMMAND, DEFAULT_START_COMMAND)),
                ): SelectSelector(
                    SelectSelectorConfig(
                        options=list(START_COMMANDS),
                        translation_key="start_command",
                        mode=SelectSelectorMode.DROPDOWN,
                    )
                ),
                vol.Required(
                    CONF_SYNC_CLOCK,
                    default=options.get(CONF_SYNC_CLOCK, DEFAULT_SYNC_CLOCK),
                ): bool,
                vol.Optional(
                    CONF_ROOM_SENSORS, default=list(options.get(CONF_ROOM_SENSORS) or [])
                ): EntitySelector(
                    EntitySelectorConfig(
                        domain="sensor", device_class="temperature", multiple=True
                    )
                ),
                vol.Required(
                    CONF_MIN_SENSORS,
                    default=options.get(CONF_MIN_SENSORS, DEFAULT_MIN_SENSORS),
                ): _number(1, 10, 1),
                vol.Required(
                    CONF_SENSOR_MAX_AGE,
                    default=options.get(CONF_SENSOR_MAX_AGE, DEFAULT_SENSOR_MAX_AGE),
                ): _number(5, 720, 5, "min"),
                vol.Required(
                    CONF_MAX_GAP, default=options.get(CONF_MAX_GAP, DEFAULT_MAX_GAP)
                ): _number(0.5, 10, 0.5, "°C"),
                vol.Required(
                    CONF_DEADBAND, default=options.get(CONF_DEADBAND, DEFAULT_DEADBAND)
                ): _number(0, 2, 0.1, "°C"),
                vol.Required(
                    CONF_SPEED_MIN, default=options.get(CONF_SPEED_MIN, DEFAULT_SPEED_MIN)
                ): _number(40, 100, 5, "%"),
                vol.Required(
                    CONF_SPEED_MAX, default=options.get(CONF_SPEED_MAX, DEFAULT_SPEED_MAX)
                ): _number(40, 100, 5, "%"),
                vol.Required(
                    CONF_RAMP, default=options.get(CONF_RAMP, DEFAULT_RAMP)
                ): _number(5, 60, 5, "%"),
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema, errors=errors)

    async def async_step_weights(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Optional weight of each room sensor in the mean (1 = normal)."""
        sensors = self._options[CONF_ROOM_SENSORS]
        if user_input is not None:
            self._options[CONF_ROOM_WEIGHTS] = {
                e: float(user_input[e]) for e in sensors if float(user_input.get(e, 1)) != 1
            }
            return self.async_create_entry(data=self._options)
        weights = self._options.get(CONF_ROOM_WEIGHTS) or {}
        schema = vol.Schema(
            {
                vol.Required(e, default=weights.get(e, 1.0)): _number(0.1, 10, 0.1)
                for e in sensors
            }
        )
        return self.async_show_form(
            step_id="weights",
            data_schema=schema,
            description_placeholders={"sensors": ", ".join(sensors)},
        )

"""Temperature setpoints for the Iwona Pellets integration."""

from __future__ import annotations

from homeassistant.components.number import NumberDeviceClass, NumberEntity, NumberMode
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.restore_state import RestoreEntity

from .const import ROOMS_TARGET_MAX, ROOMS_TARGET_MIN, ROOMS_TARGET_STEP
from .coordinator import IwonaConfigEntry, IwonaCoordinator
from .entity import IwonaEntity
from .registers import (
    NUMBERS,
    REG_TURBINE_SPEED,
    TURBINE_SPEED_STEP,
    NumberSpec,
    scale_value,
)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: IwonaConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    coordinator = entry.runtime_data
    entities: list[NumberEntity] = [IwonaNumber(coordinator, spec) for spec in NUMBERS]
    entities.append(IwonaTurbineSpeedNumber(coordinator))
    entities.append(IwonaRoomsTargetNumber(coordinator))
    async_add_entities(entities)


class IwonaNumber(IwonaEntity, NumberEntity):
    """A basic setting. Limits come from the controller itself when available."""

    _attr_device_class = NumberDeviceClass.TEMPERATURE
    _attr_mode = NumberMode.BOX

    def __init__(self, coordinator: IwonaCoordinator, spec: NumberSpec) -> None:
        super().__init__(coordinator, spec.key)
        self._spec = spec
        self._attr_native_unit_of_measurement = spec.unit
        self._attr_native_step = spec.step
        self._attr_entity_registry_enabled_default = spec.enabled

    @property
    def native_min_value(self) -> float:
        limits = self.coordinator.limits.get(self._spec.reg)
        if limits:
            return round(limits[0] * self._spec.scale, 3)
        return self._spec.default_min

    @property
    def native_max_value(self) -> float:
        limits = self.coordinator.limits.get(self._spec.reg)
        if limits:
            return round(limits[1] * self._spec.scale, 3)
        return self._spec.default_max

    @property
    def native_value(self) -> float | None:
        raw = self.raw(self._spec.reg)
        if raw is None:
            return None
        return scale_value(raw, self._spec.scale, True)

    async def async_set_native_value(self, value: float) -> None:
        await self.coordinator.async_write(
            self._spec.reg, round(value / self._spec.scale)
        )


class IwonaTurbineSpeedNumber(IwonaEntity, NumberEntity):
    """Manual hot-air distribution speed (register 121), used in manual mode.

    Disabled by default (diagnostic): the rooms regulation writes it. Limits come from the stove (221 / 321),
    40..100 % otherwise; the value is rounded to 5 % and read back after writing.
    """

    _attr_native_unit_of_measurement = "%"
    _attr_native_step = TURBINE_SPEED_STEP
    _attr_mode = NumberMode.SLIDER
    _attr_entity_registry_enabled_default = False
    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator: IwonaCoordinator) -> None:
        super().__init__(coordinator, "turbine_manual_speed")

    @property
    def native_min_value(self) -> float:
        return self.coordinator.turbine_speed_limits[0]

    @property
    def native_max_value(self) -> float:
        return self.coordinator.turbine_speed_limits[1]

    @property
    def native_value(self) -> float | None:
        return self.raw(REG_TURBINE_SPEED)

    async def async_set_native_value(self, value: float) -> None:
        await self.coordinator.async_set_turbine_speed(value)


class IwonaRoomsTargetNumber(IwonaEntity, NumberEntity, RestoreEntity):
    """Setpoint of the rooms regulation (kept by Home Assistant, not by the stove)."""

    _attr_device_class = NumberDeviceClass.TEMPERATURE
    _attr_native_unit_of_measurement = "°C"
    _attr_native_min_value = ROOMS_TARGET_MIN
    _attr_native_max_value = ROOMS_TARGET_MAX
    _attr_native_step = ROOMS_TARGET_STEP
    _attr_mode = NumberMode.BOX

    def __init__(self, coordinator: IwonaCoordinator) -> None:
        super().__init__(coordinator, "rooms_target_temperature")

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        last = await self.async_get_last_state()
        if last is not None:
            try:
                value = float(last.state)
            except ValueError:
                value = None
            if value is not None and ROOMS_TARGET_MIN <= value <= ROOMS_TARGET_MAX:
                self.coordinator.regulation.setpoint = value

    @property
    def native_value(self) -> float:
        return self.coordinator.regulation.setpoint

    async def async_set_native_value(self, value: float) -> None:
        value = round(value / ROOMS_TARGET_STEP) * ROOMS_TARGET_STEP
        if not ROOMS_TARGET_MIN <= value <= ROOMS_TARGET_MAX:
            raise ValueError(f"Rooms setpoint {value} out of range")
        await self.coordinator.regulation.async_set_setpoint(value)
        self.async_write_ha_state()

"""Real Home Assistant: config flow, options, rooms regulation, restore, unload.

Runs only where pytest-homeassistant-custom-component is installed (CI job
"home-assistant"); skipped elsewhere. The stove is the fake Modbus stove of
the other tests, listening on 127.0.0.1.
"""

from __future__ import annotations

import logging
import pathlib

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")

from homeassistant import config_entries  # noqa: E402
from homeassistant.core import HomeAssistant, State  # noqa: E402
from homeassistant.data_entry_flow import FlowResultType  # noqa: E402
from homeassistant.helpers import entity_registry as er  # noqa: E402
from homeassistant.setup import async_setup_component  # noqa: E402
from pytest_homeassistant_custom_component.common import (  # noqa: E402
    MockConfigEntry,
    mock_restore_cache,
)

from fake_stove import FakeStove  # noqa: E402

DOMAIN = "iwona_pellets"
REPO_COMPONENTS = str(pathlib.Path(__file__).resolve().parent.parent / "custom_components")


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations, hass):
    """The test tool loads its own custom_components package: add ours to it.

    The fake stove listens on 127.0.0.1: the tests ask for ``socket_enabled``.
    """
    import custom_components
    from homeassistant import loader

    if REPO_COMPONENTS not in list(custom_components.__path__):
        custom_components.__path__.append(REPO_COMPONENTS)
    hass.data.pop(loader.DATA_CUSTOM_COMPONENTS, None)
    yield


def _seed(stove: FakeStove) -> None:
    def set_reg(r, v):  # 1-based in the documentation, 0-based on the wire
        stove.regs[r - 1] = v

    set_reg(1, 98)
    set_reg(5, 245)
    set_reg(6, 21)          # work wood: heating
    set_reg(12, 2)
    set_reg(16, 55)
    set_reg(17, 45)         # blower power
    set_reg(31, 5)          # fresh-air damper
    set_reg(36, 214)
    for r, v in zip(range(109, 116), (2026, 12, 8, 1, 20, 0, 0)):
        set_reg(r, v)
    set_reg(102, 1)
    set_reg(100, 65)
    set_reg(107, 215)
    set_reg(108, 180)
    set_reg(10102, 2)
    set_reg(11001, 0)       # hot-air distribution: auto
    set_reg(121, 60)
    set_reg(221, 40)
    set_reg(321, 100)


async def _start_stove() -> FakeStove:
    fake = FakeStove("rtu_over_tcp")
    _seed(fake)
    await fake.start()
    return fake


async def _add_entry(hass: HomeAssistant, stove: FakeStove):
    assert await async_setup_component(hass, "http", {})
    r = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    assert r["type"] is FlowResultType.FORM and r["step_id"] == "user"
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {
        "name": "Salon", "host": "127.0.0.1", "port": stove.port, "slave": 1,
        "framing": "rtu_over_tcp"})
    assert r["type"] is FlowResultType.CREATE_ENTRY, r.get("errors")
    await hass.async_block_till_done()
    return r["result"]


def _entity(hass: HomeAssistant, entry, domain: str, key: str) -> str:
    entity_id = er.async_get(hass).async_get_entity_id(domain, DOMAIN, f"{entry.entry_id}_{key}")
    assert entity_id, key
    return entity_id


async def test_setup_options_regulation_and_unload(socket_enabled, hass: HomeAssistant, caplog) -> None:
    caplog.set_level(logging.WARNING)
    stove = await _start_stove()
    try:
        await _scenario_setup_options_regulation_and_unload(hass, stove, caplog)
    finally:
        await stove.stop()


async def _scenario_setup_options_regulation_and_unload(hass, stove, caplog) -> None:
    hass.states.async_set("sensor.bath", "18.3", {"unit_of_measurement": "°C", "device_class": "temperature"})
    entry = await _add_entry(hass, stove)
    assert entry.state is config_entries.ConfigEntryState.LOADED

    select = _entity(hass, entry, "select", "turbine_regulation")
    target = _entity(hass, entry, "number", "rooms_target_temperature")
    state_sensor = _entity(hass, entry, "sensor", "turbine_regulation_state")
    assert hass.states.get(select).state == "auto"
    assert hass.states.get(select).attributes["options"] == ["auto", "rooms"]
    assert float(hass.states.get(target).state) == 20.0
    assert hass.states.get(state_sensor).state == "disabled"
    # the raw-mode trial selector no longer exists, the manual speed stays (disabled)
    registry = er.async_get(hass)
    assert registry.async_get_entity_id("select", DOMAIN, f"{entry.entry_id}_turbine_mode") is None
    speed = registry.async_get(_entity(hass, entry, "number", "turbine_manual_speed"))
    assert speed.disabled_by is er.RegistryEntryDisabler.INTEGRATION

    # options: the form is shown, then one room sensor (no weight step)
    r = await hass.config_entries.options.async_init(entry.entry_id)
    assert r["type"] is FlowResultType.FORM and r["step_id"] == "init"
    r = await hass.config_entries.options.async_configure(r["flow_id"], {
        "scan_interval": 15, "start_command": "1", "sync_clock": False,
        "room_sensors": ["sensor.bath"], "min_sensors": 1, "sensor_max_age": 120,
        "max_gap": 3, "deadband": 0.5, "speed_min": 40, "speed_max": 100, "ramp": 10})
    assert r["type"] is FlowResultType.CREATE_ENTRY, r.get("errors")
    await hass.async_block_till_done()
    assert entry.options["room_sensors"] == ["sensor.bath"]

    # rooms regulation: from the real 45 %, ramp +10 % -> 55 %, then manual
    await hass.services.async_call("select", "select_option", {"entity_id": select, "option": "rooms"}, blocking=True)
    await hass.async_block_till_done()
    assert stove.regs[11000] == 2 and stove.regs[120] == 55
    assert hass.states.get(select).state == "rooms"
    assert hass.states.get(state_sensor).state == "active"
    assert float(hass.states.get(_entity(hass, entry, "sensor", "rooms_average_temperature")).state) == 18.3
    assert hass.states.get(_entity(hass, entry, "sensor", "turbine_requested_speed")).state == "55"

    # setpoint from the number entity
    await hass.services.async_call("number", "set_value", {"entity_id": target, "value": 19.5}, blocking=True)
    assert float(hass.states.get(target).state) == 19.5

    # unload: the fan is given back to the stove
    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    assert stove.regs[11000] == 0
    errors = [r for r in caplog.records if r.levelno >= logging.ERROR]
    assert not errors, errors


async def test_reconfigure_keeps_the_entities(socket_enabled, hass: HomeAssistant) -> None:
    """The converter moves to another address: same entities, new address."""
    old, new = await _start_stove(), await _start_stove()
    try:
        assert await async_setup_component(hass, "http", {})
        entry = MockConfigEntry(
            domain=DOMAIN, title="Salon", unique_id=f"127.0.0.1:{old.port}:1",
            data={"host": "127.0.0.1", "port": old.port, "slave": 1, "framing": "rtu_over_tcp"},
        )
        entry.add_to_hass(hass)
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
        registry = er.async_get(hass)
        before = {e.entity_id: e.unique_id for e in er.async_entries_for_config_entry(registry, entry.entry_id)}
        address = _entity(hass, entry, "sensor", "converter_address")
        assert hass.states.get(address).state == "127.0.0.1"
        assert hass.states.get(address).attributes["port"] == old.port

        r = await entry.start_reconfigure_flow(hass)
        assert r["type"] is FlowResultType.FORM and r["step_id"] == "reconfigure"
        r = await hass.config_entries.flow.async_configure(
            r["flow_id"], {"host": "127.0.0.1", "port": 1, "slave": 1, "framing": "rtu_over_tcp"})
        assert r["errors"] == {"base": "cannot_connect"}
        r = await hass.config_entries.flow.async_configure(
            r["flow_id"], {"host": "127.0.0.1", "port": new.port, "slave": 1, "framing": "rtu_over_tcp"})
        assert r["type"] is FlowResultType.ABORT and r["reason"] == "reconfigure_successful"
        await hass.async_block_till_done()
        assert entry.data["port"] == new.port and entry.unique_id == f"127.0.0.1:{new.port}:1"
        assert entry.state is config_entries.ConfigEntryState.LOADED
        assert hass.states.get(address).attributes["port"] == new.port
        after = {e.entity_id: e.unique_id for e in er.async_entries_for_config_entry(registry, entry.entry_id)}
        assert after == before
        assert await hass.config_entries.async_remove(entry.entry_id)
        await hass.async_block_till_done()
    finally:
        # not stop(): it would wait for ever if a failure left a connection open
        old.server.close()
        new.server.close()


async def test_choice_restored_after_restart(socket_enabled, hass: HomeAssistant) -> None:
    stove = await _start_stove()
    try:
        await _scenario_choice_restored(hass, stove)
    finally:
        await stove.stop()


async def _scenario_choice_restored(hass, stove) -> None:
    hass.states.async_set("sensor.bath", "18.3", {"unit_of_measurement": "°C", "device_class": "temperature"})
    mock_restore_cache(hass, [
        State("select.salon_hot_air_distribution", "rooms"),
        State("number.salon_rooms_setpoint", "21.5"),
    ])
    assert await async_setup_component(hass, "http", {})
    entry = MockConfigEntry(
        domain=DOMAIN, title="Salon", unique_id="restore",
        data={"host": "127.0.0.1", "port": stove.port, "slave": 1, "framing": "rtu_over_tcp"},
        options={"room_sensors": ["sensor.bath"]},
    )
    # the entity ids above must match what the entities get from their names
    registry = er.async_get(hass)
    registry.async_get_or_create("select", DOMAIN, f"{entry.entry_id}_turbine_regulation",
                                 suggested_object_id="salon_hot_air_distribution")
    registry.async_get_or_create("number", DOMAIN, f"{entry.entry_id}_rooms_target_temperature",
                                 suggested_object_id="salon_rooms_setpoint")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert hass.states.get("select.salon_hot_air_distribution").state == "rooms"
    assert float(hass.states.get("number.salon_rooms_setpoint").state) == 21.5
    assert stove.regs[11000] == 2
    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()

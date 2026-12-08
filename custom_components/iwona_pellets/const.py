"""Constants for the Iwona Pellets integration."""

from __future__ import annotations

DOMAIN = "iwona_pellets"

CONF_SLAVE = "slave"
CONF_FRAMING = "framing"
CONF_SCAN_INTERVAL = "scan_interval"
CONF_START_COMMAND = "start_command"
CONF_SYNC_CLOCK = "sync_clock"

DEFAULT_NAME = "Iwona Pellets"
DEFAULT_PORT = 8899  # default TCP port of the Elfin EW11
DEFAULT_SLAVE = 1
DISPLAY_REFRESH_SECONDS = 10  # refresh of the display image
DEFAULT_SCAN_INTERVAL = 15  # seconds
MIN_SCAN_INTERVAL = 5
MAX_SCAN_INTERVAL = 300

# Value written to register 102 to start the stove: 1 = START (short key press),
# 2 = START with a long key press.
START_COMMANDS = ("1", "2")
DEFAULT_START_COMMAND = 1
DEFAULT_SYNC_CLOCK = True
CLOCK_MAX_DRIFT = 120  # seconds of difference tolerated before the clock is rewritten
CLOCK_RETRY_SECONDS = 3600  # minimum delay between two automatic attempts

# Hot-air distribution regulation from room sensors (options)
CONF_ROOM_SENSORS = "room_sensors"
CONF_ROOM_WEIGHTS = "room_weights"
CONF_MIN_SENSORS = "min_sensors"
CONF_SENSOR_MAX_AGE = "sensor_max_age"  # minutes
CONF_MAX_GAP = "max_gap"  # degC
CONF_DEADBAND = "deadband"  # degC
CONF_SPEED_MIN = "speed_min"  # %
CONF_SPEED_MAX = "speed_max"  # %
CONF_RAMP = "ramp"  # % per cycle

DEFAULT_MIN_SENSORS = 1
# A sensor that only reports on change can stay silent for an hour (seen on the
# first trial): 120 minutes avoids needless fall-backs to auto.
DEFAULT_SENSOR_MAX_AGE = 120
DEFAULT_MAX_GAP = 3.0
DEFAULT_DEADBAND = 0.5
DEFAULT_SPEED_MIN = 40
DEFAULT_SPEED_MAX = 100
DEFAULT_RAMP = 10
DEFAULT_ROOMS_TARGET = 20.0
ROOMS_TARGET_MIN = 5.0
ROOMS_TARGET_MAX = 30.0
ROOMS_TARGET_STEP = 0.5
REGULATION_INTERVAL = 60  # seconds between two computations
MIN_WRITE_INTERVAL = 30  # seconds between two speed writes

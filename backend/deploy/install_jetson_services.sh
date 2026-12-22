#!/usr/bin/env bash
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Please run with sudo: sudo bash backend/deploy/install_jetson_services.sh"
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SERVICE_USER="${SUDO_USER:-wheeltec}"
WHEELTEC_HOME="$(getent passwd "$SERVICE_USER" | cut -d: -f6)"

if [ -z "$WHEELTEC_HOME" ]; then
  WHEELTEC_HOME="/home/wheeltec"
fi

cat >/etc/systemd/system/env-sensor-bridge.service <<EOF
[Unit]
Description=FieldSense ROS environment sensor bridge
After=network.target

[Service]
Type=simple
User=$SERVICE_USER
WorkingDirectory=$WHEELTEC_HOME
ExecStart=/bin/bash -lc 'source /opt/ros/melodic/setup.bash && source /home/wheeltec/wheeltec_robot/devel/setup.bash && roslaunch env_sensor_bridge env_sensor.launch'
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

cat >/etc/systemd/system/fieldsense-api.service <<EOF
[Unit]
Description=FieldSense APP backend API
After=network.target env-sensor-bridge.service
Wants=env-sensor-bridge.service

[Service]
Type=simple
User=$SERVICE_USER
WorkingDirectory=$BACKEND_DIR
Environment=DATA_SOURCE=csv
Environment=CSV_SOURCE_FILE=/home/wheeltec/env_data_jetson.csv
Environment=CSV_POLL_SECONDS=1
Environment=SERIAL_PORT=/dev/env_esp32
Environment=SERIAL_BAUD=115200
Environment=DATABASE_FILE=$BACKEND_DIR/sensor_data.db
Environment=OFFLINE_AFTER_SECONDS=30
ExecStart=/bin/bash -lc 'python3 simple_server.py'
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable env-sensor-bridge.service
systemctl enable fieldsense-api.service
systemctl restart env-sensor-bridge.service
systemctl restart fieldsense-api.service

echo "Installed and started:"
systemctl --no-pager --full status env-sensor-bridge.service | sed -n '1,12p'
systemctl --no-pager --full status fieldsense-api.service | sed -n '1,12p'

#!/usr/bin/env bash
set -e

echo "=========================================================="
echo "  ParkPulse IoT Smart Parking Network - Setup Script"
echo "=========================================================="

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "[1/4] Setting up Python virtual environment..."
cd backend
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi
./venv/bin/python -m pip install --upgrade pip
./venv/bin/python -m pip install -r requirements.txt

echo "[2/4] Initializing Database & Seeding Initial Data..."
./venv/bin/python seed.py

echo "[3/4] Installing Frontend NPM Packages..."
cd "$ROOT_DIR/frontend"
npm install

echo "[4/4] Building Frontend Distribution..."
npm run build

echo "=========================================================="
echo "  Setup Completed Successfully!"
echo "  Run ./scripts/start.sh to launch the application."
echo "=========================================================="

#!/usr/bin/env bash

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "=========================================================="
echo "  Starting ParkPulse Smart Parking Network Locally"
echo "=========================================================="

cleanup() {
    echo ""
    echo "Shutting down servers..."
    kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
    exit 0
}

trap cleanup SIGINT SIGTERM EXIT

# Start Backend on Port 5001 (macOS AirPlay safe port)
echo "[1/2] Starting Flask REST API Backend on http://127.0.0.1:5001..."
cd "$ROOT_DIR/backend"
./venv/bin/python run.py &
BACKEND_PID=$!

sleep 2

# Start Frontend Vite Dev Server
echo "[2/2] Starting React Frontend on http://localhost:5173..."
cd "$ROOT_DIR/frontend"
npm run dev &
FRONTEND_PID=$!

echo ""
echo "=========================================================="
echo "  ParkPulse Dashboard: http://localhost:5173"
echo "  REST API Base URL:   http://127.0.0.1:5001/api/v1"
echo "  Default Login:       admin@smartparking.io / admin123"
echo "  Press Ctrl+C to stop all servers."
echo "=========================================================="

wait

#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "=========================================================="
echo "  Running Complete Test Suite (Backend & Frontend)"
echo "=========================================================="

echo "[1/2] Executing Pytest Backend & Integration Tests..."
cd "$ROOT_DIR/backend"
PYTHONPATH=. ./venv/bin/python -m pytest -v

echo "[2/2] Validating Frontend TypeScript Compilation & Build..."
cd "$ROOT_DIR/frontend"
npm run build

echo "=========================================================="
echo "  ALL TESTS PASSED WITH ZERO ERRORS!"
echo "=========================================================="

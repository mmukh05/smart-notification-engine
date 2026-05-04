#!/bin/bash
# Start script for Smart Notification Decision Engine
# Kills any existing processes on ports 3000/8000, then starts both servers.

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"

echo "Cleaning up ports..."
lsof -ti:3000 | xargs kill -9 2>/dev/null
lsof -ti:8000 | xargs kill -9 2>/dev/null
sleep 1
echo "Ports 3000 and 8000 cleared"

echo ""
echo "Starting backend on :8000..."
cd "$BACKEND_DIR"
nohup python3 -m uvicorn main:app --port 8000 > /tmp/notification-engine-backend.log 2>&1 &
BACKEND_PID=$!

# Wait for backend to be ready
for i in {1..10}; do
  if curl -s http://localhost:8000/ > /dev/null 2>&1; then
    echo "Backend ready (PID $BACKEND_PID)"
    break
  fi
  sleep 1
done

echo ""
echo "Starting frontend on :3000..."
cd "$FRONTEND_DIR"
npx vite --port 3000 --host &
FRONTEND_PID=$!

# Wait for frontend to be ready
for i in {1..10}; do
  if curl -s http://localhost:3000/ > /dev/null 2>&1; then
    echo "Frontend ready (PID $FRONTEND_PID)"
    break
  fi
  sleep 1
done

echo ""
echo "========================================="
echo "  Notification Decision Engine"
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:8000"
echo "  API Docs: http://localhost:8000/docs"
echo "========================================="
echo ""
echo "Press Ctrl+C to stop both servers."

trap "echo ''; echo 'Shutting down...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM
wait

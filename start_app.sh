#!/bin/bash
#
# EVO2 Portal Startup Script
#
# Usage: ./start_app.sh [start|stop|restart|status|logs]
#

APP_DIR="/var/www/evo2"
BACKEND_DIR="$APP_DIR/backend"
FRONTEND_DIR="$APP_DIR/frontend"
BACKEND_VENV="$BACKEND_DIR/venv"
BACKEND_LOG="$BACKEND_DIR/logs/backend.log"
FRONTEND_LOG="$FRONTEND_DIR/frontend.log"
BACKEND_PID="$BACKEND_DIR/backend.pid"
FRONTEND_PID="$FRONTEND_DIR/frontend.pid"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_backend_running() {
    if [ -f "$BACKEND_PID" ]; then
        pid=$(cat "$BACKEND_PID")
        if ps -p "$pid" > /dev/null 2>&1; then
            return 0
        fi
    fi
    return 1
}

check_frontend_running() {
    if [ -f "$FRONTEND_PID" ]; then
        pid=$(cat "$FRONTEND_PID")
        if ps -p "$pid" > /dev/null 2>&1; then
            return 0
        fi
    fi
    return 1
}

start_backend() {
    log_info "Starting backend..."

    if check_backend_running; then
        log_warn "Backend already running (PID: $(cat $BACKEND_PID))"
        return 0
    fi

    # Create logs directory
    mkdir -p "$BACKEND_DIR/logs"

    # Check for virtual environment
    if [ ! -d "$BACKEND_VENV" ]; then
        log_error "Virtual environment not found at $BACKEND_VENV"
        log_info "Create it with: python3.12 -m venv $BACKEND_VENV"
        return 1
    fi

    cd "$BACKEND_DIR"
    source "$BACKEND_VENV/bin/activate"

    # Start with uvicorn
    nohup python -m uvicorn main:app --host 0.0.0.0 --port 5536 > "$BACKEND_LOG" 2>&1 &
    echo $! > "$BACKEND_PID"

    sleep 2

    if check_backend_running; then
        log_info "Backend started successfully (PID: $(cat $BACKEND_PID))"
        log_info "API docs: http://localhost:5536/api/docs"
    else
        log_error "Failed to start backend. Check logs: $BACKEND_LOG"
        return 1
    fi
}

start_frontend() {
    log_info "Starting frontend..."

    if check_frontend_running; then
        log_warn "Frontend already running (PID: $(cat $FRONTEND_PID))"
        return 0
    fi

    # Check for node_modules
    if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
        log_error "node_modules not found. Run 'npm install' in $FRONTEND_DIR first"
        return 1
    fi

    cd "$FRONTEND_DIR"

    # Start Next.js on port 3005
    nohup npx next start -p 3005 > "$FRONTEND_LOG" 2>&1 &
    echo $! > "$FRONTEND_PID"

    sleep 3

    if check_frontend_running; then
        log_info "Frontend started successfully (PID: $(cat $FRONTEND_PID))"
        log_info "Web UI: http://localhost:3005"
    else
        log_error "Failed to start frontend. Check logs: $FRONTEND_LOG"
        return 1
    fi
}

stop_backend() {
    log_info "Stopping backend..."

    if [ -f "$BACKEND_PID" ]; then
        pid=$(cat "$BACKEND_PID")
        if ps -p "$pid" > /dev/null 2>&1; then
            kill "$pid"
            sleep 2
            if ps -p "$pid" > /dev/null 2>&1; then
                kill -9 "$pid"
            fi
            log_info "Backend stopped"
        fi
        rm -f "$BACKEND_PID"
    else
        log_warn "Backend not running"
    fi
}

stop_frontend() {
    log_info "Stopping frontend..."

    if [ -f "$FRONTEND_PID" ]; then
        pid=$(cat "$FRONTEND_PID")
        if ps -p "$pid" > /dev/null 2>&1; then
            kill "$pid"
            sleep 2
            if ps -p "$pid" > /dev/null 2>&1; then
                kill -9 "$pid"
            fi
            log_info "Frontend stopped"
        fi
        rm -f "$FRONTEND_PID"
    else
        log_warn "Frontend not running"
    fi
}

status() {
    echo "=== EVO2 Portal Status ==="
    echo

    if check_backend_running; then
        echo -e "Backend:  ${GREEN}Running${NC} (PID: $(cat $BACKEND_PID))"
        echo "  API:    http://localhost:5536"
        echo "  Docs:   http://localhost:5536/api/docs"
    else
        echo -e "Backend:  ${RED}Stopped${NC}"
    fi

    echo

    if check_frontend_running; then
        echo -e "Frontend: ${GREEN}Running${NC} (PID: $(cat $FRONTEND_PID))"
        echo "  Web UI: http://localhost:3005"
    else
        echo -e "Frontend: ${RED}Stopped${NC}"
    fi

    echo
}

logs() {
    echo "=== Backend Logs ==="
    if [ -f "$BACKEND_LOG" ]; then
        tail -50 "$BACKEND_LOG"
    else
        echo "No backend logs found"
    fi

    echo
    echo "=== Frontend Logs ==="
    if [ -f "$FRONTEND_LOG" ]; then
        tail -50 "$FRONTEND_LOG"
    else
        echo "No frontend logs found"
    fi
}

case "$1" in
    start)
        start_backend
        start_frontend
        echo
        status
        ;;
    stop)
        stop_frontend
        stop_backend
        ;;
    restart)
        stop_frontend
        stop_backend
        sleep 2
        start_backend
        start_frontend
        echo
        status
        ;;
    status)
        status
        ;;
    logs)
        logs
        ;;
    backend)
        case "$2" in
            start) start_backend ;;
            stop) stop_backend ;;
            restart) stop_backend; sleep 1; start_backend ;;
            *) echo "Usage: $0 backend [start|stop|restart]" ;;
        esac
        ;;
    frontend)
        case "$2" in
            start) start_frontend ;;
            stop) stop_frontend ;;
            restart) stop_frontend; sleep 1; start_frontend ;;
            *) echo "Usage: $0 frontend [start|stop|restart]" ;;
        esac
        ;;
    *)
        echo "EVO2 Portal Control Script"
        echo
        echo "Usage: $0 {start|stop|restart|status|logs}"
        echo "       $0 backend {start|stop|restart}"
        echo "       $0 frontend {start|stop|restart}"
        echo
        echo "Commands:"
        echo "  start     - Start both backend and frontend"
        echo "  stop      - Stop both backend and frontend"
        echo "  restart   - Restart both services"
        echo "  status    - Show service status"
        echo "  logs      - Show recent logs"
        exit 1
        ;;
esac

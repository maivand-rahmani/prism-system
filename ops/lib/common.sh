#!/usr/bin/env bash
# Shared helpers of ops/prism: messages, paths, ports and docker compose.
# Sourced by ops/prism, never run.

REPO_ROOT="$(cd -- "$OPS_DIR/.." && pwd)"
ENV_FILE="${PRISM_ENV_FILE:-$REPO_ROOT/.env}"
# A checkout at ~/server/prism/app keeps its state in ~/server/prism/state.
if [[ "$(basename "$REPO_ROOT")" == app ]]; then
  STATE_DIR="${PRISM_STATE_DIR:-$(dirname "$REPO_ROOT")/state}"
else
  STATE_DIR="${PRISM_STATE_DIR:-$REPO_ROOT/.state}"
fi
export PRISM_STATE_DIR="$STATE_DIR"
# Compose wants a tag for every command; only `start` picks a real one.
export PRISM_IMAGE_TAG=none

note() { printf 'prism: %s\n' "$*"; }
warn() { printf 'prism: WARNING: %s\n' "$*" >&2; }
die() {
  printf 'prism: %s\n' "$*" >&2
  exit 1
}

require_tools() {
  local missing=() tool
  for tool in docker git curl awk sed; do
    command -v "$tool" >/dev/null 2>&1 || missing+=("$tool")
  done
  ((${#missing[@]} == 0)) || die "missing on this server: ${missing[*]}"
  docker info >/dev/null 2>&1 ||
    die 'cannot reach Docker. Is it running (sudo systemctl start docker), and is this user in the docker group (sudo usermod -aG docker "$USER", then sign in again)?'
  docker compose version >/dev/null 2>&1 || die 'the Docker Compose plugin (docker compose) is not installed'
}

# start, update and rollback never run twice at the same time. A nested start
# (from update or rollback) keeps the lock of its parent.
take_lock() {
  mkdir -p "$STATE_DIR" 2>/dev/null || true
  [[ -w "$STATE_DIR" ]] || die "cannot write to $STATE_DIR; run as the user who owns it"
  chmod 700 "$STATE_DIR"
  [[ -z "${PRISM_LOCK_HELD:-}" ]] || return 0
  command -v flock >/dev/null 2>&1 || return 0
  exec 9>"$STATE_DIR/lock"
  flock -n 9 || die 'another ops/prism command is working right now; try again when it is done'
  export PRISM_LOCK_HELD=1
}

# --- ports -------------------------------------------------------------------

# True when something on this server listens on the TCP port. Reads the kernel's
# own table, so it needs neither root nor extra tools.
port_busy() { # port
  local hex
  printf -v hex '%04X' "$1"
  # A server without IPv6 has no tcp6 file.
  { cat /proc/net/tcp /proc/net/tcp6 2>/dev/null || true; } |
    awk -v p=":$hex" '$4 == "0A" && substr($2, length($2) - 4) == p { found = 1 } END { exit !found }'
}

first_free_port() { # start
  local port="$1"
  while port_busy "$port"; do port=$((port + 1)); done
  printf '%s' "$port"
}

# --- compose -----------------------------------------------------------------

uses_caddy() { [[ "${PRISM_PROXY:-caddy}" == caddy ]]; }
has_reference() { [[ -n "${PRISM_REFERENCE_DOMAIN:-}" ]]; }

app_services() {
  echo showcase
  ! has_reference || echo reference-app
}

compose() {
  local dir="$OPS_DIR/compose"
  local files=(-f "$dir/compose.yaml")
  ! has_reference || files+=(-f "$dir/compose.reference.yaml")
  ! uses_caddy || files+=(-f "$dir/compose.caddy.yaml")
  if [[ -n "${PRISM_PROXY_NETWORK:-}" ]]; then
    files+=(-f "$dir/compose.network.yaml")
    ! has_reference || files+=(-f "$dir/compose.reference-network.yaml")
  fi
  docker compose -p prism --project-directory "$dir" --env-file /dev/null "${files[@]}" "$@"
}

container_of() { compose ps -q "$1" 2>/dev/null | head -n 1; }

is_running() { # service
  local id
  id="$(container_of "$1")"
  [[ -n "$id" && "$(docker inspect -f '{{.State.Running}}' "$id" 2>/dev/null)" == true ]]
}

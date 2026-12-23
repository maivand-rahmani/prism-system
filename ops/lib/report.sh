#!/usr/bin/env bash
# What the owner reads: addresses, status and doctor. Sourced by ops/prism.

print_addresses() {
  local ip
  ip="$(own_addresses | head -n 1)"
  if [[ -n "$PRISM_DOMAIN" ]]; then
    printf '  Showcase       https://%s\n' "$PRISM_DOMAIN"
  elif uses_caddy; then
    printf '  Showcase       http://%s (by address, not encrypted)\n' "${ip:-SERVER-ADDRESS}"
    printf '  Next step      ops/prism domain set prism.example.com\n'
  else
    printf '  Showcase       http://127.0.0.1:%s on this server\n' "$PRISM_PORT"
    printf '  From your PC   ssh -L %s:127.0.0.1:%s USER@%s, then open http://localhost:%s\n' \
      "$PRISM_PORT" "$PRISM_PORT" "${ip:-SERVER}" "$PRISM_PORT"
    printf '  Next step      ops/prism domain set prism.example.com\n'
  fi
  ! has_reference || printf '  Reference App  https://%s\n' "$PRISM_REFERENCE_DOMAIN"
}

cmd_status() {
  local running wanted
  running="$(release_of current)"
  wanted="$(checkout_release)"
  printf 'Version   %s%s\n' "${running:-not started yet}" \
    "$([[ "$running" == "$wanted" ]] || printf ' (the checkout is at %s; ops/prism start applies it)' "$wanted")"
  printf 'Previous  %s\n\n' "$(release_of previous | grep . || echo none)"
  compose ps -a --format 'table {{.Service}}\t{{.Status}}'
  echo
  print_addresses
  echo
  df -h "$STATE_DIR" | awk 'NR == 2 { printf "  Disk    %s free of %s\n", $4, $2 }'
  awk '/^MemTotal/ { t = $2 } /^MemAvailable/ { a = $2 } END { printf "  Memory  %d MB free of %d MB\n", a / 1024, t / 1024 }' /proc/meminfo
}

# --- doctor ------------------------------------------------------------------

PROBLEMS=0
good() { printf '  ok    %s\n' "$*"; }
hint() { printf '  note  %s\n' "$*"; }
bad() {
  printf '  FIX   %s\n' "$*"
  PROBLEMS=$((PROBLEMS + 1))
}

doctor_server() {
  local free_mb memory_mb
  free_mb="$(df -Pm "$REPO_ROOT" | awk 'NR == 2 { print $4 }')"
  if ((free_mb < 4096)); then bad "only $free_mb MB of disk left; a build needs about 4 GB (docker builder prune frees the build cache of all projects)"; else good "disk: $((free_mb / 1024)) GB free"; fi
  memory_mb="$(awk '/^(MemTotal|SwapTotal)/ { s += $2 } END { print int(s / 1024) }' /proc/meminfo)"
  if ((memory_mb < 1900)); then bad "memory with swap is $memory_mb MB; a build needs about 2 GB, so add swap"; else good "memory with swap: $memory_mb MB"; fi
  if command -v systemctl >/dev/null 2>&1 && systemctl is-system-running >/dev/null 2>&1; then
    if systemctl is-enabled docker >/dev/null 2>&1; then good 'Docker starts with the server'; else bad 'Docker does not start after a reboot: sudo systemctl enable docker'; fi
  fi
}

doctor_updates() {
  if ! is_clean; then
    hint 'the checkout has local changes, so ops/prism update will refuse to run'
  fi
  if GIT_TERMINAL_PROMPT=0 git -C "$REPO_ROOT" ls-remote -q --exit-code origin HEAD >/dev/null 2>&1; then
    good 'updates: the repository can be reached'
  else
    bad 'updates: git cannot reach the repository from this server (git ls-remote origin shows why)'
  fi
}

doctor_apps() {
  local service port id health
  for service in $(app_services); do
    [[ "$service" == showcase ]] && port="$PRISM_PORT" || port="$PRISM_REFERENCE_PORT"
    id="$(container_of "$service")"
    health="$([[ -z "$id" ]] || docker inspect -f '{{.State.Health.Status}}' "$id" 2>/dev/null || true)"
    if [[ "$health" == healthy ]] && curl -fs --noproxy '*' -o /dev/null --max-time 10 "http://127.0.0.1:$port/"; then
      good "$service answers on 127.0.0.1:$port"
    else
      bad "$service does not answer (${health:-not started}): ops/prism start, then ops/prism logs $service"
    fi
  done
}

doctor_domains() {
  local host code
  if uses_caddy; then
    if is_running caddy; then good 'the HTTPS proxy runs'; else bad 'the HTTPS proxy does not run: ops/prism start'; fi
  fi
  [[ -n "$PRISM_DOMAIN" ]] || hint 'no domain connected yet: ops/prism domain set prism.example.com'
  for host in $(all_hosts); do
    code="$(https_code "$host")"
    if [[ "$code" =~ ^[23] ]]; then
      good "https://$host answers with a valid certificate"
      [[ "$PRISM_TLS" != internal ]] || hint "the certificate is self-signed (PRISM_TLS=internal); browsers will warn"
      [[ "$(dns_state "$host")" == ok ]] || hint "$(explain_dns "$host")"
    else
      bad "https://$host does not answer. $(explain_dns "$host")"
      ! uses_caddy || hint 'ports 80 and 443 must also be open in the firewall of the server (sudo ufw allow 80,443/tcp) and of the hosting provider'
      uses_caddy || hint 'the lines for your own proxy: ops/prism proxy'
    fi
  done
}

cmd_doctor() {
  require_tools
  good 'Docker and Docker Compose work'
  doctor_server
  doctor_updates
  if [[ -f "$ENV_FILE" ]]; then
    (validate_settings) || PROBLEMS=$((PROBLEMS + 1))
    doctor_apps
    doctor_domains
  else
    hint 'not set up yet: ops/prism start'
  fi
  ((PROBLEMS == 0)) || die "found problems: $PROBLEMS"
  note 'everything looks fine'
}

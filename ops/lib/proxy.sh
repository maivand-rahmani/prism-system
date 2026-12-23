#!/usr/bin/env bash
# Domains and HTTPS: the Caddyfile, the lines for a proxy that already runs on
# the server, and the checks of DNS and certificates. Sourced by ops/prism.

# --- our own Caddy -----------------------------------------------------------

caddy_site() { # address port
  # lb_try_duration: requests wait while a new version takes over the port.
  printf '\n%s {\n\tencode zstd gzip\n\treverse_proxy 127.0.0.1:%s {\n\t\tlb_try_duration 20s\n\t\tlb_try_interval 250ms\n\t}\n}\n' "$1" "$2"
}

render_caddyfile() {
  local host
  echo '# Written by ops/prism from .env; edits here are replaced. Other projects of'
  echo '# this server go into sites/NAME.caddy next to this file.'
  printf '{\n\tadmin unix//run/caddy/admin.sock\n\tpersist_config off\n\tskip_install_trust\n'
  [[ -z "$PRISM_ACME_EMAIL" ]] || printf '\temail %s\n' "$PRISM_ACME_EMAIL"
  [[ "$PRISM_TLS" != internal ]] || printf '\tlocal_certs\n'
  printf '}\n'
  caddy_site "${PRISM_DOMAIN:-:80}" "$PRISM_PORT"
  for host in $PRISM_EXTRA_DOMAINS; do
    printf '\n%s {\n\tredir https://%s{uri} permanent\n}\n' "$host" "$PRISM_DOMAIN"
  done
  ! has_reference || caddy_site "$PRISM_REFERENCE_DOMAIN" "$PRISM_REFERENCE_PORT"
  printf '\nimport /etc/caddy/sites/*.caddy\n'
}

# Checks the new configuration in a throwaway container before the running
# Caddy sees it, then loads it without dropping connections.
apply_caddy() {
  uses_caddy || return 0
  local dir="$STATE_DIR/caddy" problem _
  mkdir -p "$dir/sites"
  chmod 755 "$dir" "$dir/sites"
  render_caddyfile >"$dir/Caddyfile.new"
  chmod 644 "$dir/Caddyfile.new"
  problem="$(compose run --rm --no-deps -T caddy caddy adapt --config /etc/caddy/Caddyfile.new --adapter caddyfile --validate 2>&1 >/dev/null)" || {
    grep -i error <<<"$problem" >&2 || printf '%s\n' "$problem" >&2
    rm -f "$dir/Caddyfile.new"
    warn "Caddy rejects the new configuration; the old one stays. If the message names a file in $dir/sites, correct that file"
    return 1
  }
  mv -f "$dir/Caddyfile.new" "$dir/Caddyfile"
  compose up -d --no-deps --wait --wait-timeout 60 caddy || return 1
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    problem="$(compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile --address unix//run/caddy/admin.sock 2>&1)" && return 0
    sleep 1
  done
  printf '%s\n' "$problem" >&2
  warn 'Caddy did not take the configuration; see: ops/prism logs caddy'
  return 1
}

# --- checks ------------------------------------------------------------------

own_addresses() { hostname -I 2>/dev/null | tr ' ' '\n' | sed '/^$/d'; }
dns_addresses() { { getent ahosts "$1" 2>/dev/null || true; } | awk '{ print $1 }' | sort -u; }

# Prints "ok", "none", or the addresses that are not this server's own.
dns_state() { # host
  local found foreign
  found="$(dns_addresses "$1")"
  [[ -n "$found" ]] || {
    echo none
    return
  }
  foreign="$(grep -Fxv -f <(own_addresses) <<<"$found" | tr '\n' ' ' || true)"
  echo "${foreign:-ok}"
}

explain_dns() { # host
  local state mine
  state="$(dns_state "$1")"
  mine="$(own_addresses | head -n 1)"
  case "$state" in
    ok) echo 'DNS points to this server' ;;
    none) echo "DNS has no record yet: add an A record for $1 with this server's public address${mine:+ (its own address: $mine)}" ;;
    *) echo "DNS points to ${state% }, not to an address of this server${mine:+ ($mine)}. That is fine behind Cloudflare or a cloud NAT; otherwise correct the A record, and remove an AAAA record you did not mean to have" ;;
  esac
}

# HTTP status of https://HOST/ on this server's own proxy, or from outside when
# the proxy is not ours. 000 = no valid HTTPS answer.
https_code() { # host
  local args=()
  if uses_caddy; then
    args=(--noproxy '*' --resolve "$1:443:127.0.0.1")
    [[ "$PRISM_TLS" != internal ]] || args+=(-k)
  fi
  curl -s -o /dev/null -w '%{http_code}' --max-time 10 "${args[@]}" "https://$1/" || true
}

all_hosts() { printf '%s\n' $PRISM_DOMAIN $PRISM_EXTRA_DOMAINS $PRISM_REFERENCE_DOMAIN; }

# Waits a little for new certificates; tells what is missing, never fails.
wait_for_https() {
  local host code deadline
  uses_caddy && [[ -n "$PRISM_DOMAIN" ]] || return 0
  for host in $(all_hosts); do
    deadline=$((SECONDS + 60))
    # Without a DNS record there is nothing to wait for.
    [[ "$(dns_state "$host")" != none || "$PRISM_TLS" == internal ]] || deadline=$SECONDS
    while code="$(https_code "$host")" && [[ ! "$code" =~ ^[23] ]] && ((SECONDS < deadline)); do sleep 3; done
    if [[ "$code" =~ ^[23] ]]; then
      note "https://$host answers"
    else
      warn "https://$host does not answer yet. $(explain_dns "$host"). Caddy keeps trying by itself; the reason is in: ops/prism logs caddy"
    fi
  done
}

# --- a proxy that already runs here ------------------------------------------

# Name and first network of a container that publishes port 443, if there is one.
foreign_proxy_container() {
  local id
  id="$(docker ps -q --filter publish=443 2>/dev/null | head -n 1)"
  [[ -n "$id" ]] || return 0
  docker inspect -f '{{.Name}} {{range $name, $_ := .NetworkSettings.Networks}}{{$name}} {{end}}' "$id" | sed 's|^/||'
}

cmd_proxy() {
  local host="${PRISM_DOMAIN:-prism.example.com}" upstream="127.0.0.1:$PRISM_PORT"
  local reference="127.0.0.1:$PRISM_REFERENCE_PORT" name='' network='' extra
  if uses_caddy; then
    note 'Prism has its own proxy (PRISM_PROXY=caddy); nothing to add elsewhere'
    return 0
  fi
  read -r name network _ < <(foreign_proxy_container) || true
  if [[ -n "$PRISM_PROXY_NETWORK" ]]; then
    upstream=prism-showcase:3000 reference=prism-reference-app:3000
  elif [[ -n "$network" ]]; then
    printf 'Ports 80/443 belong to the container "%s". It cannot see 127.0.0.1 of this server,\nso first let Prism join its network:\n\n  ops/prism set PRISM_PROXY_NETWORK %s\n  ops/prism start\n  ops/prism proxy\n' "$name" "$network"
    return 0
  fi
  [[ -n "$PRISM_DOMAIN" ]] || printf 'No domain is set yet (ops/prism domain set HOST); the example uses %s.\n\n' "$host"
  printf 'Add ONE of these to the proxy that already runs here, then reload it.\n\n--- Caddy (Caddyfile) ---\n%s {\n\treverse_proxy %s\n}\n' "$host" "$upstream"
  for extra in $PRISM_EXTRA_DOMAINS; do printf '%s {\n\tredir https://%s{uri} permanent\n}\n' "$extra" "$host"; done
  ! has_reference || printf '%s {\n\treverse_proxy %s\n}\n' "$PRISM_REFERENCE_DOMAIN" "$reference"
  printf '\n--- nginx (/etc/nginx/sites-available/prism) ---\n'
  nginx_site "$host${PRISM_EXTRA_DOMAINS:+ $PRISM_EXTRA_DOMAINS}" "$upstream"
  ! has_reference || nginx_site "$PRISM_REFERENCE_DOMAIN" "$reference"
  [[ -z "$PRISM_PROXY_NETWORK" ]] || return 0
  printf '\nCertificate for nginx: sudo certbot --nginx'
  printf ' -d %s' "$host" $PRISM_EXTRA_DOMAINS $PRISM_REFERENCE_DOMAIN
  echo
}

nginx_site() { # names upstream
  local ipv6=''
  # nginx refuses to start on an IPv6 address that the server does not have.
  [[ ! -s /proc/net/if_inet6 ]] || ipv6=$'\n    listen [::]:80;'
  cat <<NGINX
server {
    listen 80;$ipv6
    server_name $1;
    location / {
        proxy_pass http://$2;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-For \$remote_addr;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
NGINX
}

# --- ops/prism domain --------------------------------------------------------

cmd_domain() { # [set|add|remove HOST]
  local action="${1:-show}" host old="$PRISM_DOMAIN" kept='' item
  case "$action" in
    show)
      show_domains
      return 0
      ;;
    set | add | remove) [[ -n "${2:-}" ]] || die "usage: ops/prism domain $action HOST" ;;
    *) die 'usage: ops/prism domain [set HOST | add HOST | remove HOST]' ;;
  esac
  take_lock
  host="$(clean_host "$2")"
  for item in $PRISM_EXTRA_DOMAINS; do [[ "$item" == "$host" ]] || kept+="${kept:+ }$item"; done
  case "$action" in
    set) PRISM_DOMAIN="$host" PRISM_EXTRA_DOMAINS="$kept" ;;
    add) PRISM_EXTRA_DOMAINS="$kept${kept:+ }$host" ;;
    remove)
      [[ "$host" != "$PRISM_DOMAIN" ]] || die "$host is the main domain; replace it with: ops/prism domain set HOST"
      PRISM_EXTRA_DOMAINS="$kept"
      ;;
  esac
  # Checked and loaded first, saved after: a refused change leaves no trace.
  (validate_settings) || exit 1
  if uses_caddy && is_running caddy; then
    apply_caddy || die 'the domain was not changed'
  fi
  setting_save PRISM_DOMAIN "$PRISM_DOMAIN"
  setting_save PRISM_EXTRA_DOMAINS "$PRISM_EXTRA_DOMAINS"
  [[ "$action" != set || -z "$old" || "$old" == "$host" ]] ||
    note "$old is no longer served; to keep it as a redirect: ops/prism domain add $old"
  if ! uses_caddy; then
    note 'saved. The proxy of this server needs to know the domain too:'
    echo
    cmd_proxy
  elif is_running caddy; then
    wait_for_https
  else
    note 'saved; start the site with: ops/prism start'
  fi
}

show_domains() {
  local host code
  if [[ -z "$PRISM_DOMAIN" ]]; then
    note 'no domain connected yet: ops/prism domain set prism.example.com'
    return 0
  fi
  for host in $(all_hosts); do
    code="$(https_code "$host")"
    if [[ "$code" =~ ^[23] ]]; then
      printf '  https://%-36s answers (%s)\n' "$host" "$code"
    else
      printf '  https://%-36s no answer yet. %s\n' "$host" "$(explain_dns "$host")"
    fi
  done
}

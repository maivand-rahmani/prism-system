#!/usr/bin/env bash
# The settings file (.env, mode 600): plain KEY='value' lines that are read, not
# executed. A value already in the environment wins. Sourced by ops/prism.

SETTINGS=(
  PRISM_DOMAIN           ''     'domain of the site; empty = plain HTTP by IP address'
  PRISM_EXTRA_DOMAINS    ''     'more addresses that redirect to it, separated by spaces'
  PRISM_REFERENCE_DOMAIN ''     'domain of the Reference App; empty = not started'
  PRISM_PROXY            caddy  'caddy = own HTTPS on 80/443; none = a proxy you already run'
  PRISM_PROXY_NETWORK    ''     'Docker network of that proxy, when it runs in a container'
  PRISM_TLS              acme   "acme = Let's Encrypt; internal = self-signed, for a trial"
  PRISM_ACME_EMAIL       ''     'optional contact for the certificate authority'
  PRISM_PORT             4100   'loopback port of Showcase'
  PRISM_REFERENCE_PORT   4101   'loopback port of the Reference App'
)

each_setting() { # callback — called with key default help
  local i
  for ((i = 0; i < ${#SETTINGS[@]}; i += 3)); do
    "$1" "${SETTINGS[i]}" "${SETTINGS[i + 1]}" "${SETTINGS[i + 2]}"
  done
}

setting_get() { # key
  [[ -f "$ENV_FILE" ]] || return 0
  awk -v k="$1" -v q="'" 'index($0, k "=") == 1 {
    sub(/^[^=]*=/, "")
    if (length($0) > 1 && (/^".*"$/ || (substr($0, 1, 1) == q && substr($0, length($0)) == q))) $0 = substr($0, 2, length($0) - 2)
    print; exit
  }' "$ENV_FILE"
}

setting_save() { # key value
  local tmp
  case "$2" in *"'"* | *$'\n'* | *$'\r'*) die "$1: no quotes or line breaks, please" ;; esac
  tmp="$(mktemp "$ENV_FILE.XXXXXX")"
  { [[ ! -f "$ENV_FILE" ]] || cat "$ENV_FILE"; } | LINE="$1='$2'" awk -v k="$1" '
    index($0, k "=") == 1 { if (!done) print ENVIRON["LINE"]; done = 1; next }
    { print }
    END { if (!done) print ENVIRON["LINE"] }' >"$tmp"
  chmod 600 "$tmp"
  mv -f "$tmp" "$ENV_FILE"
}

add_missing_setting() { # key default help
  grep -q "^$1=" "$ENV_FILE" || printf "# %s\n%s='%s'\n" "$3" "$1" "$2" >>"$ENV_FILE"
}

load_setting() { # key default
  local value
  if [[ -z "${!1+x}" ]]; then
    value="$(setting_get "$1")"
    printf -v "$1" '%s' "${value:-$2}"
  fi
  export "${1?}"
}

load_settings() { each_setting load_setting; }

# PRISM_DOMAIN=prism.example.com ops/prism start: remember it for later runs.
keep_environment_value() { [[ -z "${!1:-}" ]] || setting_save "$1" "${!1}"; }

# Creates the settings on the first run and adds new ones after an update.
ensure_settings() {
  local created=0 answer=''
  if [[ ! -f "$ENV_FILE" ]]; then
    created=1
    (umask 077 && echo '# Prism on this server, written by ops/prism. Change with: ops/prism set KEY VALUE' >"$ENV_FILE")
  fi
  each_setting add_missing_setting
  ((created)) || return 0

  note "settings: $ENV_FILE"
  if [[ -z "${PRISM_PROXY:-}" ]] && { port_busy 80 || port_busy 443; }; then
    setting_save PRISM_PROXY none
    note 'port 80 or 443 already belongs to another program here, so Prism will not take them (PRISM_PROXY=none)'
  fi
  setting_save PRISM_PORT "$(first_free_port 4100)"
  setting_save PRISM_REFERENCE_PORT "$(first_free_port $(($(setting_get PRISM_PORT) + 1)))"
  each_setting keep_environment_value
  if [[ -t 0 && -z "${PRISM_DOMAIN:-}" ]]; then
    while read -r -p 'Domain, for example prism.example.com (Enter = connect one later): ' answer && [[ -n "$answer" ]]; do
      ! answer="$(clean_host "$answer")" || {
        setting_save PRISM_DOMAIN "$answer"
        break
      }
    done
  fi
}

# --- host names --------------------------------------------------------------

is_host() {
  local re='^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])$'
  [[ ${#1} -le 253 && "$1" =~ $re && ! "$1" =~ ^[0-9.]+$ ]]
}

# Accepts what people paste ("https://Prism.Example.com/") and prints the bare
# host name. A name like призма.рф becomes its xn-- form, with the help of the
# site's own image.
clean_host() { # text
  local host="$1" image
  host="${host#http://}"
  host="${host#https://}"
  host="${host%%/*}"
  host="${host%.}"
  if LC_ALL=C grep -q '[^ -~]' <<<"$host"; then
    image="$(docker image ls -q prism-showcase 2>/dev/null | head -n 1)"
    [[ -n "$image" ]] || die "write $host in its xn-- form, or connect it after the first start: ops/prism domain set $host"
    host="$(docker run --rm --network none --entrypoint node "$image" -p 'new URL("http://" + process.argv[1]).hostname' "$host" 2>/dev/null)" ||
      die "not a domain name: $1"
  fi
  host="$(tr '[:upper:]' '[:lower:]' <<<"$host")"
  is_host "$host" || die "not a domain name: $1"
  printf '%s' "$host"
}

validate_settings() {
  local errors=() host seen=' '
  case "$PRISM_PROXY" in caddy | none) ;; *) errors+=('PRISM_PROXY: caddy or none') ;; esac
  case "$PRISM_TLS" in acme | internal) ;; *) errors+=('PRISM_TLS: acme or internal') ;; esac
  for host in PRISM_PORT PRISM_REFERENCE_PORT; do
    [[ "${!host}" =~ ^[1-9][0-9]{3,4}$ && "${!host}" -ge 1024 && "${!host}" -le 65535 ]] || errors+=("$host: a port from 1024 to 65535")
  done
  [[ "$PRISM_PORT" != "$PRISM_REFERENCE_PORT" ]] || errors+=('PRISM_REFERENCE_PORT: must differ from PRISM_PORT')
  [[ -z "$PRISM_ACME_EMAIL" || "$PRISM_ACME_EMAIL" =~ ^[^[:space:]{}@]+@[^[:space:]{}@]+$ ]] || errors+=('PRISM_ACME_EMAIL: not an email address')
  [[ -z "$PRISM_PROXY_NETWORK" ]] || docker network inspect "$PRISM_PROXY_NETWORK" >/dev/null 2>&1 ||
    errors+=("PRISM_PROXY_NETWORK: Docker has no network called $PRISM_PROXY_NETWORK (see: docker network ls)")
  [[ -n "$PRISM_DOMAIN" || -z "$PRISM_EXTRA_DOMAINS" ]] || errors+=('PRISM_EXTRA_DOMAINS: needs PRISM_DOMAIN first')
  for host in $PRISM_DOMAIN $PRISM_EXTRA_DOMAINS $PRISM_REFERENCE_DOMAIN; do
    is_host "$host" || errors+=("$host: not a domain name")
    [[ "$seen" != *" $host "* ]] || errors+=("$host: is set twice")
    seen+="$host "
  done
  ((${#errors[@]} == 0)) || {
    printf 'prism: please correct these settings (ops/prism set KEY VALUE):\n' >&2
    printf '  - %s\n' "${errors[@]}" >&2
    exit 1
  }
}

# --- commands ----------------------------------------------------------------

cmd_set() { # KEY [value]
  local key="${1:-}" value known=0 i
  for ((i = 0; i < ${#SETTINGS[@]}; i += 3)); do [[ "${SETTINGS[i]}" != "$key" ]] || known=1; done
  ((known)) || die "unknown setting: ${key:-(none)}. The list: ops/prism config"
  [[ -f "$ENV_FILE" ]] || die 'not set up yet; run: ops/prism start'
  if (($# > 1)); then value="$2"; else read -r -p "$key: " value || true; fi
  case "$key" in PRISM_DOMAIN | PRISM_REFERENCE_DOMAIN) [[ -z "$value" ]] || value="$(clean_host "$value")" ;; esac
  setting_save "$key" "$value"
  note "$key saved; apply it with: ops/prism start"
}

show_setting() { printf '  %-24s %-28s %s\n' "$1" "$(setting_get "$1")" "$3"; }

cmd_config() {
  [[ -f "$ENV_FILE" ]] || die 'not set up yet; run: ops/prism start'
  printf '%s\n' "$ENV_FILE"
  each_setting show_setting
}

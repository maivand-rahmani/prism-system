#!/usr/bin/env bash
# Versions: build, check, switch, update and roll back. Sourced by ops/prism.
#
# An image is tagged with the commit it was built from. $STATE_DIR/current and
# $STATE_DIR/previous name the commits that run now and ran before; only those
# two images are kept.

head_commit() { git -C "$REPO_ROOT" rev-parse "${1:-HEAD}"; }
is_clean() { [[ -z "$(git -C "$REPO_ROOT" status --porcelain)" ]]; }
release_of() { cat "$STATE_DIR/$1" 2>/dev/null || true; } # current|previous

# The commit, or "<commit>-dirty" for a checkout with local changes.
checkout_release() {
  local commit
  commit="$(head_commit)" || die "$REPO_ROOT is not a git checkout"
  is_clean && echo "${commit:0:12}" || echo "${commit:0:12}-dirty"
}

image_exists() { # service release
  docker image inspect "prism-$1:$2" >/dev/null 2>&1
}

images_exist() { # release
  local service
  for service in $(app_services); do image_exists "$service" "$1" || return 1; done
}

build_images() { # force
  local service
  for service in $(app_services); do
    if [[ "$1" == 1 || "$PRISM_IMAGE_TAG" == *-dirty ]] || ! image_exists "$service" "$PRISM_IMAGE_TAG"; then
      note "building $service $PRISM_IMAGE_TAG (the first build takes several minutes)"
      compose build "$service" || return 1
    fi
  done
}

# Runs a new image next to the working site, without any port, and waits for
# its health check. The site is only touched when this passes.
try_image() { # service
  local name="prism-try-$1" health='' _
  docker rm -f "$name" >/dev/null 2>&1 || true
  note "checking $1 $PRISM_IMAGE_TAG before switching"
  compose run -d --no-deps --name "$name" "$1" >/dev/null || return 1
  for _ in {1..40}; do
    health="$(docker inspect -f '{{.State.Status}} {{.State.Health.Status}}' "$name")"
    [[ "$health" == 'running starting' ]] || break
    sleep 2
  done
  [[ "$health" == 'running healthy' ]] || {
    docker logs --tail 40 "$name" >&2 || true
    docker inspect -f '{{range .State.Health.Log}}{{.Output}}{{end}}' "$name" >&2 || true
  }
  docker rm -f "$name" >/dev/null 2>&1 || true
  [[ "$health" == 'running healthy' ]]
}

check_new_images() {
  local service id wanted
  for service in $(app_services); do
    id="$(container_of "$service")"
    wanted="$(docker image inspect -f '{{.Id}}' "prism-$service:$PRISM_IMAGE_TAG")"
    [[ -n "$id" && "$(docker inspect -f '{{.Image}} {{.State.Running}}' "$id")" == "$wanted true" ]] ||
      try_image "$service" || return 1
  done
}

start_apps() {
  # shellcheck disable=SC2046
  compose up -d --no-build --remove-orphans --wait --wait-timeout 120 $(app_services)
}

# A port must be free or already ours.
check_ports() {
  local port service pair
  if uses_caddy && ! is_running caddy; then
    for port in 80 443; do
      ! port_busy "$port" || die "port $port belongs to another program on this server. Keep that program and use it as the proxy: ops/prism set PRISM_PROXY none, then ops/prism start"
    done
  fi
  for pair in "$PRISM_PORT showcase" "$PRISM_REFERENCE_PORT reference-app"; do
    read -r port service <<<"$pair"
    [[ "$service" == showcase ]] || has_reference || continue
    ! port_busy "$port" || [[ "$(docker port "$(container_of "$service")" 3000 2>/dev/null)" == *":$port" ]] ||
      die "port $port is in use; choose another, for example: ops/prism set $([[ "$service" == showcase ]] && echo PRISM_PORT || echo PRISM_REFERENCE_PORT) $(first_free_port $((port + 1)))"
  done
}

remember_release() {
  local running
  running="$(release_of current)"
  [[ "$running" != "$PRISM_IMAGE_TAG" ]] || return 0
  [[ -z "$running" ]] || echo "$running" >"$STATE_DIR/previous"
  echo "$PRISM_IMAGE_TAG" >"$STATE_DIR/current"
}

# Removes Prism's own images of older versions; never anything else.
remove_old_images() {
  local image
  docker image ls --format '{{.Repository}}:{{.Tag}}' 2>/dev/null |
    grep -E '^prism-(showcase|reference-app):' |
    while read -r image; do
      case "${image##*:}" in
        "$(release_of current)" | "$(release_of previous)") ;;
        *) docker image rm "$image" >/dev/null 2>&1 || true ;;
      esac
    done || true
}

cmd_start() {
  local force=0 running
  case "${1:-}" in '') ;; --build) force=1 ;; *) die "unknown option: $1" ;; esac
  ensure_settings
  load_settings
  validate_settings
  PRISM_IMAGE_TAG="$(checkout_release)"
  check_ports
  build_images "$force" || die 'the build failed; the running site was not touched'
  check_new_images || die 'the new version does not answer; the running site was not touched'

  if ! start_apps; then
    # shellcheck disable=SC2046
    compose logs --tail 40 $(app_services) >&2 || true
    running="$(release_of current)"
    if [[ -n "$running" && "$running" != "$PRISM_IMAGE_TAG" ]] && images_exist "$running"; then
      note "starting $running again"
      PRISM_IMAGE_TAG="$running" start_apps || true
    fi
    die 'the new version did not start'
  fi
  remember_release
  remove_old_images
  apply_caddy || die 'the site runs, but its proxy does not; see the message above'
  wait_for_https
  echo
  print_addresses
}

# Moves the checkout, but never throws away commits that exist only here.
move_checkout() { # commit
  local upstream
  upstream="$(git -C "$REPO_ROOT" rev-parse --verify -q '@{upstream}')" || return 1
  git -C "$REPO_ROOT" merge-base --is-ancestor HEAD "$upstream" || return 1
  git -C "$REPO_ROOT" reset -q --keep "$1"
}

cmd_update() {
  local before after
  is_clean || die "the checkout has local changes (git -C $REPO_ROOT status); commit or remove them first"
  git -C "$REPO_ROOT" rev-parse -q --verify '@{upstream}' >/dev/null ||
    die 'this checkout follows no remote branch; switch to one, for example: git switch main'
  before="$(head_commit)"
  note "getting the newest $(git -C "$REPO_ROOT" rev-parse --abbrev-ref HEAD)"
  git -C "$REPO_ROOT" pull -q --ff-only || die 'git pull failed; nothing changed'
  after="$(head_commit)"
  [[ "$before" != "$after" ]] || note 'already the newest version'
  # A fresh process, because the update may bring a newer ops/prism.
  "$OPS_DIR/prism" start && return 0
  [[ "$before" != "$after" ]] || die 'see the message above'
  note "undoing the update: back to ${before:0:12}"
  move_checkout "$before" || die "could not return the checkout to $before; the running site is unchanged"
  "$OPS_DIR/prism" start || die 'the previous version does not start either, so the new one is not the cause; see the message above and run: ops/prism doctor'
  die "the update to ${after:0:12} failed and was undone; the site runs ${before:0:12}"
}

cmd_rollback() {
  local previous
  previous="$(release_of previous)"
  [[ -n "$previous" ]] || die 'there is no previous version yet'
  [[ "$previous" != *-dirty ]] || die "the previous version $previous was built from local changes, so it cannot be restored"
  is_clean || die "the checkout has local changes (git -C $REPO_ROOT status); commit or remove them first"
  note "going back to $previous"
  move_checkout "$previous" || die 'this checkout has commits of its own; choose the version yourself with git, then run: ops/prism start'
  "$OPS_DIR/prism" start || die 'the previous version did not start; run: ops/prism doctor'
  note 'ops/prism update brings the newest version again'
}

cmd_restart() {
  [[ -n "$(container_of showcase)" ]] || die 'nothing runs yet; use: ops/prism start'
  compose restart "$@"
}

cmd_stop() {
  compose down --remove-orphans
  note 'stopped; settings and certificates are kept (ops/prism start brings it back)'
}

cmd_logs() {
  local follow=() services=() arg
  for arg in "$@"; do
    case "$arg" in -f | --follow) follow=(-f) ;; *) services+=("$arg") ;; esac
  done
  compose logs --tail 200 "${follow[@]}" "${services[@]}"
}

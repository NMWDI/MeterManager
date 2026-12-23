#!/usr/bin/env bash
# Run from the VM checkout under the workflow's exclusive lock.
set -euo pipefail
revision=$1
file=$2
log() { printf '%s %s\n' "$(date -u +%FT%TZ)" "$*"; }

phase="Repository validation"
phase_start=$SECONDS
progress() {
    log "$phase completed in $((SECONDS - phase_start))s"
    phase=$1
    phase_start=$SECONDS
    log "Starting $phase"
}

resources() {
    local available swap disk load
    read -r available swap < <(awk '
        /MemAvailable:/ { available=$2 }
        /SwapTotal:/ { total=$2 }
        /SwapFree:/ { free=$2 }
        END { print int(available/1024), int((total-free)/1024) }
    ' /proc/meminfo)
    read -r load _ < /proc/loadavg
    disk=$(df -h --output=avail . | awk 'NR==2 {print $1}')
    log "RAM available ${available} MiB | Swap used ${swap} MiB | Load (1m) $load | Disk free $disk"
    if (( available < 500 )); then
        log "WARNING: Available RAM below 500 MiB"
    fi
}

heartbeat_pid=
heartbeat() {
    # Stop the pending timer immediately when the build finishes.
    local timer
    trap 'kill "$timer" 2>/dev/null || true; exit 0' TERM
    while kill -0 "$$" 2>/dev/null; do
        sleep 30 &
        timer=$!
        wait "$timer"
        log "BUILD ACTIVE | Elapsed $((SECONDS - phase_start))s"
        resources
    done
}

stop_heartbeat() {
    if [[ -n $heartbeat_pid ]]; then
        kill "$heartbeat_pid" 2>/dev/null || true
        wait "$heartbeat_pid" || true
        heartbeat_pid=
    fi
}

report_failure() {
    log "Deployment failed during $phase after ${SECONDS}s (status $1)"
    resources || true
}

trap 'report_failure "$?"' EXIT
log "Starting $phase"
git merge-base --is-ancestor HEAD "$revision" || { log "Cannot fast-forward HEAD"; exit 1; }
git diff --quiet HEAD -- "$file" || { log "Local changes in $file"; exit 1; }
stage=$(mktemp -d)
current=(docker compose -f "$file")
# Resolve runtime env files, certificates and project name against the VM checkout.
candidate=(docker compose --project-directory "$PWD" -f "$stage/$file" -f "$stage/build.yml")
declare -A previous=()
replacing=false

ready() {
    local deadline=$((SECONDS + 90))
    while (( SECONDS < deadline )); do
        # Probe inside each container. Neither service publishes a host port.
        if ! timeout 8 "${current[@]}" exec -T api curl -fsS --max-time 5 \
            http://127.0.0.1:8000/openapi.json | grep -F '"PVACD Meter API"' >/dev/null; then
            log "API did not return the expected OpenAPI document"
        elif ! timeout 8 "${current[@]}" exec -T frontend wget -T 5 -t 1 -qO- \
            http://127.0.0.1/ | grep -F 'id="root"' >/dev/null; then
            log "Frontend did not return the application HTML"
        else
            log "API and frontend ready"
            return 0
        fi
        sleep 5
    done
    log "Readiness deadline exceeded"
    return 1
}

finish() {
    local status=$? image
    set +e
    stop_heartbeat
    if (( status != 0 )); then
        report_failure "$status"
        timeout 10 "${current[@]}" ps -a
        if $replacing; then
            timeout 10 "${current[@]}" logs --timestamps --tail 50 api frontend
        fi
        local restored=true
        for image in "${!previous[@]}"; do
            docker image tag "${previous[$image]}" "$image" || {
                log "ERROR restoring $image"
                restored=false
            }
        done
        if $replacing; then
            if $restored && (( ${#previous[@]} == 2 )); then
                log "Restoring previous application"
                timeout 90 "${current[@]}" up -d --no-build --force-recreate --no-deps api frontend &&
                    ready || log "ERROR rollback failed, manual intervention required"
                "${current[@]}" ps -a
            else
                log "No complete previous image pair available for rollback"
            fi
        fi
    fi
    log "Cleaning up deployment staging directory"
    rm -rf -- "$stage"
    if (( status == 0 )); then log "Deployed $revision in ${SECONDS}s"; fi
    exit "$status"
}
trap finish EXIT

progress "VM resource inspection"
log "Preparing $revision with $file"
log "Available CPUs: $(nproc)"
uptime
free -h
df -h . "$stage"
timeout 15 docker system df || true
progress "Deployment staging"
git archive "$revision" -- api frontend "$file" | tar -x -C "$stage"
# Keep local Vite environment inputs, including .env.production.
for env in frontend/.env*; do
    if [[ -f $env && $env != *.example ]]; then cp "$env" "$stage/frontend/"; fi
done
cat > "$stage/build.yml" <<YAML
services:
  api:
    build:
      context: $stage/api
  frontend:
    build:
      context: $stage/frontend
YAML
progress "Compose validation"
"${candidate[@]}" config -q
"${current[@]}" ps -a
progress "Rollback image preparation"
images=$("${current[@]}" config --images)
for service in api frontend; do
    image=$(grep -E "[-_]${service}(:latest)?$" <<<"$images")
    image=${image%:latest}
    container=$("${current[@]}" ps -q "$service")
    if [[ -n $container ]]; then
        id=$(docker inspect --format '{{.Image}}' "$container")
    elif ! id=$(docker image inspect --format '{{.Id}}' "$image" 2>/dev/null); then
        continue
    fi
    docker image tag "$id" "$image:rollback"
    previous[$image]=$id
done

progress "Docker image build"
# Never let monitoring or its child processes inherit the deployment lock.
heartbeat 9>&- &
heartbeat_pid=$!
DOCKER_BUILDKIT=1 BUILDKIT_PROGRESS=plain "${candidate[@]}" build
stop_heartbeat
progress "Replacement time budget check"
# Leave time within the SSH command budget for readiness and recovery.
(( SECONDS < 23 * 60 )) || { log "Insufficient time left for safe replacement"; exit 1; }
progress "Container replacement"
replacing=true
timeout 90 "${candidate[@]}" up -d --no-build
"${candidate[@]}" ps -a
progress "API and frontend readiness checks"
ready
progress "Git fast-forward"
# Keep the original checkout (including the legacy API bind mount) until verified.
git merge --ff-only "$revision"
replacing=false
log "$phase completed in $((SECONDS - phase_start))s"

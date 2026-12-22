#!/usr/bin/env bash
# Run from the VM checkout under the workflow's exclusive lock.
set -euo pipefail
revision=$1
file=$2
log() { printf '%s %s\n' "$(date -u +%FT%TZ)" "$*"; }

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
    if (( status != 0 )); then
        log "Deployment failed after ${SECONDS}s (status $status)"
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
    rm -rf -- "$stage"
    exit "$status"
}
trap finish EXIT

log "Preparing $revision with $file"
log "Available CPUs: $(nproc)"
uptime
free -h
df -h . "$stage"
timeout 15 docker system df || true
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
"${candidate[@]}" config -q
"${current[@]}" ps -a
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

log "Building both images"
start=$SECONDS
if ! DOCKER_BUILDKIT=1 BUILDKIT_PROGRESS=plain "${candidate[@]}" build; then
    log "Build failed after $((SECONDS-start))s"
    exit 1
fi
log "Build completed in $((SECONDS-start))s"
# Leave time within the SSH command budget for readiness and recovery.
(( SECONDS < 23 * 60 )) || { log "Insufficient time left for safe replacement"; exit 1; }
replacing=true
timeout 90 "${candidate[@]}" up -d --no-build
"${candidate[@]}" ps -a
ready
# Keep the original checkout (including the legacy API bind mount) until verified.
git merge --ff-only "$revision"
replacing=false
log "Deployed $revision in ${SECONDS}s"

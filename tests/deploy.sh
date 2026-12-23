#!/usr/bin/env bash
# Local regression test. Only Compose config is real, all engine calls are stubbed.
set -euo pipefail
root=$(git rev-parse --show-toplevel)
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
cd "$tmp"
mkdir api frontend bin
cp "$root"/docker-compose.*yml .
touch api/.env_{devserver,production,local} frontend/.env.{devserver,production}
for file in docker-compose.*yml; do docker-compose -f "$file" config -q; done
git init -q
git config user.name test
git config user.email test@example.org
echo old > api/code
echo original > backup.sh
git add .
git commit -qm initial
git branch old
echo new > api/code
git commit -qam candidate
revision=$(git rev-parse HEAD)
git checkout -q old
echo local >> backup.sh

export PATH="$tmp/bin:$PATH"
cat > bin/docker <<'MOCK'
#!/usr/bin/env bash
set -eu
echo "$*" >> calls
case " $* " in
    *" config "*) shift; exec docker-compose "$@" ;;
    *" ps -q "*) echo "${!#}" ;;
    *" inspect "*) echo "old-${!#}" ;;
    *" build ")
        grep -qx old api/code
        shift
        context=$(docker-compose "${@:1:$#-1}" config --format json |
            python3 -c 'import json,sys; print(json.load(sys.stdin)["services"]["api"]["build"]["context"])')
        grep -qx new "$context/code"
        if [[ $scenario == build || $scenario == success ]]; then sleep 2; fi
        [[ $scenario != build ]] || exit 17
        ;;
    *" --force-recreate "*) touch restored ;;
    *" up "*) [[ $scenario != up ]] ;;
    *" exec -T api "*)
        [[ $scenario != api || -f restored ]] && echo '"PVACD Meter API"'
        ;;
    *" exec -T frontend "*)
        [[ $scenario != frontend || -f restored ]] && echo '<div id="root">'
        ;;
esac
MOCK
chmod +x bin/docker
# Exercise the timeout path without waiting 90 seconds.
sed 's/SECONDS + 90/SECONDS + 2/; s/sleep 5/sleep 2/; s/sleep 30/sleep 1/; /heartbeat_pid=\$!/a\    echo "$heartbeat_pid" > monitor.pid
' "$root/scripts/deploy.sh" > run
export scenario
for scenario in build up api frontend success; do
    : > calls
    rm -f restored
    result=0
    bash run "$revision" docker-compose.development.yml >output 2>&1 || result=$?
    cat output
    grep -q 'Starting Repository validation' output
    grep -q 'Starting Docker image build' output
    grep -q 'Cleaning up deployment staging directory' output
    if kill -0 "$(cat monitor.pid)" 2>/dev/null; then exit 1; fi
    if [[ $scenario == build || $scenario == success ]]; then
        grep -q 'BUILD ACTIVE | Elapsed' output
        grep -q 'RAM available .*Swap used .*Load .*Disk free' output
    fi
    grep -qx local backup.sh
    if grep -Eq ' down| prune' calls; then exit 1; fi
    if [[ $scenario == success ]]; then
        [[ $result == 0 && ! -e restored ]]
        grep -q "Deployed $revision in" output
        grep -q 'Git fast-forward completed' output
        grep -qx new api/code
        grep -q ' up -d --no-build' calls
        grep -q 'exec -T api' calls
        grep -q 'exec -T frontend' calls
    else
        [[ $result != 0 ]]
        case "$scenario" in
            build) phase="Docker image build"; [[ $result == 17 ]] ;;
            up) phase="Container replacement" ;;
            *) phase="API and frontend readiness checks" ;;
        esac
        grep -q "Deployment failed during $phase .* (status $result)" output
        grep -qx old api/code
        grep -q 'image tag old-api .*api$' calls
        grep -q 'image tag old-frontend .*frontend$' calls
        if [[ $scenario == build ]]; then
            if grep -q ' up ' calls; then exit 1; fi
        else
            [[ -f restored ]]
        fi
    fi
    echo "PASS $scenario"
done

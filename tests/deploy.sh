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
        [[ $scenario != build ]]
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
sed 's/SECONDS + 90/SECONDS + 2/; s/sleep 5/sleep 2/' "$root/scripts/deploy.sh" > run
export scenario
for scenario in build up api frontend success; do
    : > calls
    rm -f restored
    result=0
    bash run "$revision" docker-compose.development.yml || result=$?
    grep -qx local backup.sh
    if grep -Eq ' down| prune' calls; then exit 1; fi
    if [[ $scenario == success ]]; then
        [[ $result == 0 && ! -e restored ]]
        grep -qx new api/code
        grep -q ' up -d --no-build' calls
        grep -q 'exec -T api' calls
        grep -q 'exec -T frontend' calls
    else
        [[ $result != 0 ]]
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

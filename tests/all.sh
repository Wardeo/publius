#!/bin/sh
# Run every suite at the same time. Each uses its own profile, ports and temporary folders.
# Extra variables: PUBLIUS_CHROMIUM (browser path), PYTHON (interpreter with Playwright), LIVE=1.
cd "$(dirname "$0")/.." || exit 1
logs=$(mktemp -d) || exit 1
trap 'rm -rf "$logs"' EXIT
start() {
  name=$1; shift
  ( "$@" >"$logs/$name.log" 2>&1; echo $? >"$logs/$name.exit" ) &
}
start reference node tests/reference.cjs
start worker node tests/worker.cjs
start automatic node tests/automatic.cjs
start host node tests/host.mjs
start codex-surface node tests/codex-surface.mjs
for name in browser privacy guide; do
  # Word splitting is intended, so PYTHON can hold a command with arguments.
  start "$name" ${PYTHON:-python3} "tests/$name.py"
done
for part in review late capture; do
  start "extension-$part" ${PYTHON:-python3} tests/extension.py "$part"
done
wait
failed=0
for result in "$logs"/*.exit; do
  name=$(basename "$result" .exit)
  if [ "$(cat "$result")" = 0 ]; then echo "PASS  $name"; else echo "FAIL  $name"; failed=1; fi
  grep -v 'HTTP/1.1' "$logs/$name.log" | sed 's/^/      /'
done
exit $failed

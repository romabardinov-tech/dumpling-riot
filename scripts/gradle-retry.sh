#!/usr/bin/env bash
# Retry rate-limited downloads only. Never mask compilation or test failures.
set -euo pipefail
if [[ $# -eq 0 ]]; then
  echo 'Usage: gradle-retry.sh TASK...' >&2
  exit 2
fi
log="$(mktemp)"
trap 'rm -f "$log"' EXIT
for attempt in 1 2 3; do
  echo "Gradle attempt $attempt/3: $*"
  set +e
  bash gradlew --no-daemon "$@" 2>&1 | tee "$log"
  statuses=("${PIPESTATUS[@]}")
  set -e
  status="${statuses[0]}"
  if [[ "${statuses[1]}" -ne 0 ]]; then exit "${statuses[1]}"; fi
  if [[ "$status" -eq 0 ]]; then exit 0; fi
  if [[ "$attempt" -eq 3 ]] || ! grep -Eqi '429( from server| Too Many Requests)|HTTP[^[:cntrl:]]*429|status code 429' "$log"; then
    exit "$status"
  fi
  echo "Remote dependency rate limit; retry in $((attempt * 30)) seconds."
  sleep "$((attempt * 30))"
done

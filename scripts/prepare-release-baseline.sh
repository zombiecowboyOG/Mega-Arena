#!/usr/bin/env bash
# Download an actual previously deployed Pages artifact. A missing/expired
# artifact must never be represented as a cross-version verification.
set -euo pipefail
target="${RELEASE_BASELINE_DIR:?Set RELEASE_BASELINE_DIR to a fresh runner-temp directory}"
test ! -e "$target" || { echo "Baseline directory already exists" >&2; exit 1; }
latest="$(gh run list --workflow pages.yml --branch main --status success --limit 1 --json databaseId --jq '.[0].databaseId' || true)"
for run in "${RELEASE_BASELINE_RUN:-}" "$latest"; do
  if [ -z "$run" ] || [ "$run" = null ]; then continue; fi
  cache="$(mktemp -d)"
  if gh run download "$run" --name github-pages --dir "$cache" &&
     tar -xf "$cache/artifact.tar" -C "$cache" &&
     test -f "$cache/index.html"; then
    rm -f "$cache/artifact.tar"
    mv "$cache" "$target"
    echo "Previous production baseline: GitHub Actions run $run"
    exit 0
  fi
  rm -rf "$cache"
done
echo "::warning::No previous Pages artifact available. Only same-build restart checks are possible."
if [ "${RELEASE_BASELINE_REQUIRED:-0}" = 1 ]; then exit 1; fi

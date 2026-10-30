#!/bin/zsh
# the whole record in uniform time, in dependency order: Sun (the planets' construction uses it) → node → planets → Moon
cd /Users/theunholyindianmagician/Mahakaal/bija-siddhi
OUT=${1:-terms-final.json}
export KALA=1 NODE_OPTIONS=--max-old-space-size=14000
FROM=slots-kala.json TERMS=$OUT node fit-terms.js sun > fit-all.log 2>&1
for b in rahu jupiter saturn mars venus mercury moon; do FROM=$OUT TERMS=$OUT node fit-terms.js $b >> fit-all.log 2>&1; done
echo DONE >> fit-all.log

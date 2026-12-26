#!/bin/bash
# Calls every route for real, good and bad. Usage: tools/api_check.sh http://localhost:5199
B=${1:-http://localhost:5199}; H=(-H "origin: $B")
want() { [ "$2" = "$3" ] && echo "ok   $1" || { echo "FAIL $1: wanted $2 got $3"; F=1; }; }
code() { curl -s -m 40 -o /dev/null -w '%{http_code}' "$@"; }
want "no origin is refused" 403 "$(code -X POST "$B/api/gossip?lang=hi-IN" -d '{}')"
want "unknown language" 400 "$(code "${H[@]}" -X POST "$B/api/gossip?lang=xx" -d '{}')"
want "GET is refused" 405 "$(code "${H[@]}" "$B/api/listen?lang=hi-IN")"
want "not a WAV" 400 "$(code "${H[@]}" -X POST "$B/api/listen?lang=hi-IN" --data-binary @package-lock.json)"
want "too long" 413 "$(head -c 1200000 /dev/zero | code "${H[@]}" -X POST "$B/api/listen?lang=hi-IN" --data-binary @-)"
want "example hears 26 words" 26 "$(curl -s -m 40 "${H[@]}" -X POST "$B/api/listen?lang=hi-IN&s=0" --data-binary @public/example/after.wav | jq '.words|length')"
want "help by phrase" true "$(curl -s -m 40 "${H[@]}" -X POST "$B/api/gossip?lang=en-IN" -d '{"said":"aunty my chest hurts"}' | jq .danger)"
R=$(curl -s -m 60 "${H[@]}" -X POST "$B/api/gossip?lang=hi-IN" -d '{"said":"फिर शर्मा जी ने क्या किया?","before":""}'); echo "aunty: $(jq -r '.text // .error' <<<"$R")"
want "gossip has a voice" true "$(jq '(.audio|length) > 5000' <<<"$R")"
exit ${F:-0}

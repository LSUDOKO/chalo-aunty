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
want "example hears 26 words" 26 "$(curl -s -m 40 "${H[@]}" -X POST "$B/api/listen?lang=hi-IN&s=0" --data-binary @public/example/hi-IN/after.wav | jq '.words|length')"
want "help by phrase" true "$(curl -s -m 40 "${H[@]}" -X POST "$B/api/gossip?lang=en-IN" -d '{"said":"aunty my chest hurts"}' | jq .danger)"
R=$(curl -s -m 60 "${H[@]}" -X POST "$B/api/gossip?lang=hi-IN" -d '{"said":"फिर शर्मा जी ने क्या किया?","before":""}'); echo "aunty: $(jq -r '.text // .error' <<<"$R")"
want "gossip has a voice" true "$(jq '(.audio|length) > 5000' <<<"$R")"
R=$(curl -s -m 60 "${H[@]}" -X POST "$B/api/gossip?lang=en-IN" -d '{"said":"","before":"","episode":2,"beat":"cliff"}'); echo "cliff: $(jq -r '.text // .error' <<<"$R")"
want "English stays English" true "$(jq '.text|ascii_downcase|test("(^| )(the|and|was|is) ")' <<<"$R")"
want "story knows tonight's episode" true "$(jq '.text|test("cat|marigold|Rao";"i")' <<<"$R")"
want "note without a walk" 400 "$(code "${H[@]}" -X POST "$B/api/note?lang=en-IN" -d '{"minutes":0}')"
R=$(curl -s -m 60 "${H[@]}" -X POST "$B/api/note?lang=hi-IN" -d '{"minutes":12,"walks":3,"episode":2}'); echo "note: $(jq -r '.text // .error' <<<"$R")"
want "family note keeps the numbers" true "$(jq '(.text|contains("12")) and (.audio|length) > 5000' <<<"$R")"
R=$(curl -s -m 60 "${H[@]}" -X POST "$B/api/gossip?lang=ta-IN" -d '{"said":"","before":"","episode":2,"beat":"open","english":true}'); echo "english: $(jq -r '.english // .error' <<<"$R")"
want "Tamil story comes with its English" true "$(jq '.english|test("cat|marigold|Rao";"i")' <<<"$R")"
want "a note is a photo" 400 "$(code "${H[@]}" -X POST "$B/api/advice?lang=en-IN" --data-binary @package-lock.json)"
want "reads the doctor's note" '{"kind":"walk","minutes":20}' "$(curl -s -m 60 "${H[@]}" -X POST "$B/api/advice?lang=hi-IN" --data-binary @public/example/note.jpg | jq -c '{kind,minutes}')"
exit ${F:-0}

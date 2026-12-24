#!/usr/bin/env bash
# Assignment 4 evidence. Usage: bash docs/assignment4/evidence.sh before|after
# Builds the app, starts it on a local port with AUTH_SECRET unset (to show the
# fallback-secret behaviour), sends the test requests and saves the output.
set -u
P=$1
E=docs/assignment4/evidence
B=http://localhost:3101
mkdir -p "$E"

unset AUTH_SECRET
npm run build >/dev/null 2>&1 || { echo "build failed"; exit 1; }
PID=
start() { # [AUTH_SECRET value]
  [ -n "$PID" ] && { kill $PID; wait $PID 2>/dev/null; }
  env ${1:+AUTH_SECRET=$1} node node_modules/next/dist/bin/next start -p 3101 >/dev/null 2>&1 &
  PID=$!
  for _ in $(seq 1 40); do curl -s -o /dev/null $B/api/health && break; sleep 0.5; done
}
trap 'kill $PID 2>/dev/null' EXIT
start

post() { # path body [cookie]
  echo "\$ curl -i -X POST $1 -d '$2'${3:+  -H 'Cookie: $3=<token>'}"
  curl -s -i -X POST "$B$1" -H 'Content-Type: application/json' ${4:+-H "Cookie: $3=$4"} -d "$2" |
    grep -iE '^(HTTP|retry-after)|^\{' | tr -d '\r'
  echo
}

curl -sSI $B/login | tr -d '\r' >"$E/headers-$P.txt"

# A session token signed with the fallback secret that is visible in the public repo.
T=$(node -e "const c=require('crypto'),e='ali@example.com',x=Math.floor(Date.now()/1000)+600,b=Buffer.from(e).toString('base64url');
const h=v=>c.createHmac('sha256','dev-only-secret').update(v).digest('hex');
console.log(process.argv[1]==='before'?b+'.'+h(e):b+'.'+x+'.'+h(e+'.'+x))" "$P")
{
  echo "\$ curl /dashboard -H 'Cookie: crs_session=<forged with the public fallback secret>'"
  curl -s -o /dev/null -w 'HTTP %{http_code}\n' $B/dashboard -H "Cookie: crs_session=$T"
  curl -s $B/dashboard -H "Cookie: crs_session=$T" | sed 's/<!-- -->//g' | grep -oE 'Signed in as [^<]*' | head -1
} >"$E/forge-$P.txt"

{
  post /api/auth/login 'null'
  post /api/auth/login '{"email":{"a":1},"password":123,"isAdmin":true}'
  post /api/auth/login 'not json'
} >"$E/validation-login-$P.txt"

[ "$P" = after ] && {
  echo '$ curl (no cookie) against the local build'
  for p in /courses /api/courses /dashboard; do curl -s -o /dev/null -w "GET $p -> HTTP %{http_code}\n" $B$p; done
} >"$E/access-$P.txt"

# The register tests need a working login, so restart with a throwaway secret
start evidence-only-secret

# Real login, to get a genuine session for the register tests
S=$(curl -s -i -X POST $B/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"ali@example.com","password":"password123"}' | grep -i '^set-cookie' | sed 's/.*crs_session=\([^;]*\).*/\1/')
if [ -n "$S" ]; then
  {
    post /api/register 'null' crs_session "$S"
    post /api/register '{"code":["CSC336"],"role":"admin"}' crs_session "$S"
    post /api/register '{"code":"CSC336"}'
  } >"$E/validation-register-$P.txt"
else
  echo "no session issued (login refused because AUTH_SECRET is unset)" >"$E/validation-register-$P.txt"
fi

{
  echo '$ 8 wrong-password logins in a row from one client'
  for i in $(seq 1 8); do
    curl -s -o /dev/null -w "attempt $i -> HTTP %{http_code}\n" -X POST $B/api/auth/login \
      -H 'Content-Type: application/json' -d '{"email":"ali@example.com","password":"guess"}'
  done
} >"$E/ratelimit-$P.txt"

tail -n +1 "$E"/*-"$P".txt

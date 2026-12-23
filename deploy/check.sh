#!/bin/sh
# Looks at the live site from outside the app. Changes nothing.  Usage: sh deploy/check.sh
U=${1:-https://geckox.net/estimate}
bad=0
expect() { # path, wanted status, wanted type
    got=$(curl -s -m 15 -o /dev/null -w '%{http_code} %{content_type}' "$U$1")
    case "$got" in "$2 "*"$3"*) echo "ok    $1  $got" ;; *) echo "WRONG $1  $got, wanted $2 $3"; bad=1 ;; esac
}
expect / 302
expect /login 302
expect /up 200 json
expect /quick 200 html
expect /projects 302
expect /admin/rates 302
expect /no-such-page 404
expect /.env 403
expect /.construction-estimate-pack 403
expect /build/missing.js 404
page=$(curl -s -m 15 "$U/no-such-page")
for file in $(echo "$page" | grep -oE "$U/build/[^\"' ]+" | sort -u); do expect "${file#"$U"}" 200; done
echo '--- headers'
curl -s -m 15 -D - -o /dev/null "$U/no-such-page" | grep -iE '^(HTTP|content-security|x-|strict|referrer|cache|set-cookie)' | sed -E 's/(estimate_session|XSRF-TOKEN)=[^;]*/\1=.../' | cut -c1-330
echo '--- parent site'
curl -s -m 15 -o /dev/null -w '%{http_code}\n' "$(echo "$U" | sed 's#/estimate$##')/"
echo '--- sign-in goes to the main site, which knows this tool'
to=$(curl -s -m 15 -o /dev/null -w '%{redirect_url}' "$U/login")
case "$to" in "$(echo "$U" | sed 's#/estimate$##')"/tools/geckox-estimate/open*) echo ok ;; *) echo "WRONG $to"; bad=1 ;; esac
code=$(curl -s -m 15 -o /dev/null -w '%{http_code}' "$to")
echo "$code"; [ "$code" = 302 ] || bad=1
echo '--- the setup call is closed to unsigned calls: wants 401'
code=$(curl -s -m 15 -X POST -d '{}' -o /dev/null -w '%{http_code}' "$U/site/setup")
echo "$code"; [ "$code" = 401 ] || bad=1
echo '--- a form reaches the app and its database: wants 302'
jar=$(mktemp)
curl -s -m 15 -c "$jar" -o /dev/null "$U/no-such-page"
token=$(awk '$6 == "XSRF-TOKEN" { print $7 }' "$jar" | sed 's/%3D/=/g')
code=$(curl -s -m 15 -b "$jar" -H "X-XSRF-TOKEN: $token" -d 'locale=bn' -o /dev/null -w '%{http_code}' "$U/language")
rm -f "$jar"
echo "$code"; [ "$code" = 302 ] || bad=1
[ $bad = 0 ] && echo 'All as expected.'
exit $bad

#!/bin/sh
# §873 ליגת הידע - בדיקות צד השרת מול אמולטור Firestore (פורט 8094). מתוך worktree בלי node_modules - משתמשים בזה של הריפו הראשי
export PATH="/c/Program Files/Android/Android Studio/jbr/bin:$PATH"
HERE="$(cd "$(dirname "$0")" && pwd -W)"
MAIN="$(cd "$HERE" && cd "$(git rev-parse --git-common-dir)/.." && pwd -W)"
export QUIZ_TESTS_PKG="$MAIN/tests/package.json"
cd "$HERE/emu" && firebase emulators:exec --only firestore --project demo-yellowzone "node \"$HERE/quiz873.emu.mjs\" $* && node \"$HERE/quiz874img.emu.mjs\" && node \"$HERE/quiz879.emu.mjs\" && node \"$HERE/quiz910.emu.mjs\" && node \"$HERE/quiz912.emu.mjs\" && node \"$HERE/quiz915.emu.mjs\" && node \"$HERE/quiz923.emu.mjs\" && node \"$HERE/open932.emu.mjs\" && node \"$HERE/quiz943.emu.mjs\" && node \"$HERE/quiz976.emu.mjs\" && node \"$HERE/views991.emu.mjs\" && node \"$HERE/places969.mjs\" && node \"$HERE/load873.mjs\" $*"

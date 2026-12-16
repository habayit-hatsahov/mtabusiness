#!/bin/sh
# §874 Yellow League שלב 2 - שרת פיתוח לבדיקת המסכים מול אמולטור Firestore (8095) + קוד השרת של שתי הליגות. פורט 5874.
# מתוך worktree בלי node_modules - משתמשים בזה של הריפו הראשי (כמו tests/quiz/run.sh)
export PATH="/c/Program Files/Android/Android Studio/jbr/bin:$PATH"
HERE="$(cd "$(dirname "$0")" && pwd -W)"
MAIN="$(cd "$HERE" && cd "$(git rev-parse --git-common-dir)/.." && pwd -W)"
export QUIZ_TESTS_PKG="$MAIN/tests/package.json"
cd "$HERE" && firebase emulators:exec --only firestore --project demo-yellowzone "node \"$HERE/dev.mjs\""

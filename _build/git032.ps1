$env:GIT_TERMINAL_PROMPT='0'; $env:GCM_INTERACTIVE='never'
$s=Get-Date; git add -A; 'add done in ' + [int]((Get-Date)-$s).TotalSeconds + 's'
python _build\git_stage_check.py
git diff --cached --name-only | Where-Object { $_ -match '\.zip$|^_research/|backup-' }
git commit -q -m "v032: evidence first (reasons, review gate), file details, aiyo camera, duplicate check, public feed, Still not fixed, 3D map, dos and donts, receipt animation; migrations 006+007"
git push -q origin main 2>&1
git log --oneline -1; git rev-parse HEAD origin/main; 'FINISHED'

$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = 'never'
Set-Location D:\AIYO
git add -A *> _build\git033.log
python _build\git_stage_check.py *>> _build\git033.log
if ($LASTEXITCODE -ne 0) { 'STAGE CHECK FAILED' | Add-Content _build\git033.log; exit 1 }
git commit -q -m "v033: admin dashboard (overview, complaints, users, activity log, roles), activity log (migration 008), island map with dots per complaint, equal home columns, UI fixes" *>> _build\git033.log
git push -q origin main *>> _build\git033.log
"DONE $LASTEXITCODE" | Add-Content _build\git033.log
git log --oneline -1 | Add-Content _build\git033.log

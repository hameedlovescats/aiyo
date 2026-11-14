$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = 'never'
Set-Location D:\AIYO
git add -A *> _build\git034.log
python _build\git_stage_check.py *>> _build\git034.log
if ($LASTEXITCODE -ne 0) { 'STAGE CHECK FAILED' | Add-Content _build\git034.log; exit 1 }
git commit -q -m "v034: Download section with Android and iPhone install steps, Download in every menu, app logo opens the website" *>> _build\git034.log
git push -q origin main *>> _build\git034.log
"DONE $LASTEXITCODE" | Add-Content _build\git034.log
git log --oneline -1 | Add-Content _build\git034.log

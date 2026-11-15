$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = 'never'
Set-Location D:\AIYO
tar -xzf _build\v036-final.tar.gz; Remove-Item _build\v036-final.tar.gz
$c = [IO.File]::ReadAllText("D:\AIYO\_build\v036-changelog.md")
[IO.File]::AppendAllText("D:\AIYO\site\versions\CHANGELOG.md", $c, (New-Object Text.UTF8Encoding $false))
Remove-Item _build\v036-changelog.md
if (-not (Select-String -Path .gitignore -Pattern 'shots036' -Quiet)) { Add-Content .gitignore "_build/test022/shots036/" }
$d = 'site\versions\v036'
if (-not (Test-Path $d)) {
  New-Item -ItemType Directory $d | Out-Null
  Get-ChildItem site -Exclude versions | Copy-Item -Destination $d -Recurse
  New-Item -ItemType Directory "$d\_server" | Out-Null
  Copy-Item pages\functions "$d\_server\functions" -Recurse
  Copy-Item pages\lib "$d\_server\lib" -Recurse
  Copy-Item pages\wrangler.toml "$d\_server\"
}
git add -A *> _build\git036.log
python _build\git_stage_check.py *>> _build\git036.log
if ($LASTEXITCODE -ne 0) { 'STAGE CHECK FAILED' | Add-Content _build\git036.log; exit 1 }
git commit -q -m "v036: aiyo! is now aiyoo! (name everywhere, new address aiyoo-lk.pages.dev with old-address redirect, new contact, no personal name), Download page fixes" *>> _build\git036.log
git push -q origin main *>> _build\git036.log
"DONE $LASTEXITCODE" | Add-Content _build\git036.log
git log --oneline -1 | Add-Content _build\git036.log

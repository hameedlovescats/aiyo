$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = 'never'
Set-Location D:\AIYO
$c = [IO.File]::ReadAllText("D:\AIYO\_build\v037-changelog.md")
[IO.File]::AppendAllText("D:\AIYO\site\versions\CHANGELOG.md", $c, (New-Object Text.UTF8Encoding $false))
Remove-Item _build\v037-changelog.md
$d = 'site\versions\v037'
if (-not (Test-Path $d)) {
  New-Item -ItemType Directory $d | Out-Null
  Get-ChildItem site -Exclude versions | Copy-Item -Destination $d -Recurse
  New-Item -ItemType Directory "$d\_server" | Out-Null
  Copy-Item pages\functions "$d\_server\functions" -Recurse
  Copy-Item pages\lib "$d\_server\lib" -Recurse
  Copy-Item pages\wrangler.toml "$d\_server\"
}
git add -A *> _build\git037.log
python _build\git_stage_check.py *>> _build\git037.log
if ($LASTEXITCODE -ne 0) { 'STAGE CHECK FAILED' | Add-Content _build\git037.log; exit 1 }
git commit -q -m "v037: legal pages brought up to date (PDPA 2022 as amended, Online Safety Act), lawyer questions" *>> _build\git037.log
git push -q origin main *>> _build\git037.log
"DONE $LASTEXITCODE" | Add-Content _build\git037.log
git log --oneline -1 | Add-Content _build\git037.log

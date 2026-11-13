# Builds D:\AIYO\deploy: only the files the live site needs (no old versions, lab folders or build tools),
# plus the security headers and robots.txt from D:\AIYO\_build\deploy. Run: powershell -File D:\AIYO\_build\make_deploy.ps1
$src = 'D:\AIYO\site'
$out = 'D:\AIYO\deploy'
if (Test-Path $out) { Remove-Item $out -Recurse -Force }
New-Item -ItemType Directory $out | Out-Null
robocopy $src $out /E /XD versions lab006 lab007 /XF *.bak *.tmp | Out-Null
Copy-Item 'D:\AIYO\_build\deploy\_headers', 'D:\AIYO\_build\deploy\robots.txt' $out
$files = Get-ChildItem $out -Recurse -File
"deploy folder: {0} files, {1:N1} MB" -f $files.Count, (($files | Measure-Object Length -Sum).Sum / 1MB)
Get-ChildItem $out | Select-Object -ExpandProperty Name

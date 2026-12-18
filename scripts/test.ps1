# Runs every check: static checks, Python unit/integration tests, and (if a Chromium browser is given) the browser test.
param([string]$Browser = '')
$ErrorActionPreference = 'Stop'
$env:PYTHONDONTWRITEBYTECODE = '1'
$root = Join-Path $PSScriptRoot '..'
& python -W ignore -I (Join-Path $root 'tools\qa\static-check.py'); if ($LASTEXITCODE) { throw 'static checks failed' }
& python -W ignore -I (Join-Path $root 'tools\qa\static-check.py') --mutate; if ($LASTEXITCODE) { throw 'a mutation was not caught' }
Push-Location (Join-Path $root 'tests\py'); try { & python -W ignore -I -m unittest discover -s . -p 'test_*.py'; if ($LASTEXITCODE) { throw 'python tests failed' } } finally { Pop-Location }
if ($Browser) { Push-Location (Join-Path $root 'tests\js'); try { & python -W ignore -I browser_test.py $Browser; if ($LASTEXITCODE) { throw 'browser tests failed' } } finally { Pop-Location } }
else { Write-Host 'Browser test skipped (pass -Browser <path to msedge.exe or chrome.exe>).' }

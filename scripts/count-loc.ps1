# Reproducible line counts. Counted: physical lines and "code lines" = non-blank lines that are not comment-only.
# Comment-only rules: Python/PowerShell '#', SQL '--', JS '//' and lines inside /* ... */ blocks, CSS /* */ blocks, HTML <!-- --> blocks.
# Excluded: vendored libraries (web/js/lib), docs, ZIPs, __pycache__. Groups: application / tests / tooling / design+markup / sql / config+scripts.
# -Inventory prints a per-file table.
param([switch]$Inventory)
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
function Measure-File([string]$path, [string]$kind) {
    $lines = [IO.File]::ReadAllLines($path); $code = 0; $inBlock = $false
    foreach ($l in $lines) {
        $t = $l.Trim(); if ($t -eq '') { continue }
        if ($inBlock) { if ($t -match '\*/$|-->$') { $inBlock = $false }; continue }
        switch ($kind) {
            'hash' { if ($t.StartsWith('#')) { continue } }
            'sql'  { if ($t.StartsWith('--')) { continue } }
            'js'   { if ($t.StartsWith('//')) { continue }; if ($t.StartsWith('/*')) { if ($t -notmatch '\*/$') { $inBlock = $true }; continue } }
            'css'  { if ($t.StartsWith('/*')) { if ($t -notmatch '\*/$') { $inBlock = $true }; continue } }
            'html' { if ($t.StartsWith('<!--')) { if ($t -notmatch '-->$') { $inBlock = $true }; continue } }
        }
        $code++
    }
    [pscustomobject]@{ Physical = $lines.Count; Code = $code }
}
$groups = @(
    @{ Name = 'Application (Python backend)'; Files = (Get-ChildItem "$root\backend" -Recurse -Filter *.py); Kind = 'hash' },
    @{ Name = 'Application (JavaScript UI)'; Files = (Get-ChildItem "$root\web\js" -Recurse -Filter *.js | Where-Object { $_.FullName -notmatch '\\lib\\' }); Kind = 'js' },
    @{ Name = 'Tests (Python + browser driver)'; Files = (Get-ChildItem "$root\tests" -Recurse -Filter *.py); Kind = 'hash' },
    @{ Name = 'QA tooling (Python)'; Files = (Get-ChildItem "$root\tools" -Recurse -Filter *.py); Kind = 'hash' },
    @{ Name = 'Design/markup (HTML, CSS)'; Files = @(Get-ChildItem "$root\web" -Filter *.html) ; Kind = 'html' },
    @{ Name = 'Design/markup (CSS)'; Files = @(Get-ChildItem "$root\web\css" -Filter *.css) ; Kind = 'css' },
    @{ Name = 'SQL schema'; Files = (Get-ChildItem "$root\db" -Filter *.sql); Kind = 'sql' },
    @{ Name = 'Scripts and config (PowerShell)'; Files = (Get-ChildItem "$root\scripts" -Filter *.ps1); Kind = 'hash' }
)
$rows = @(); $detail = @()
foreach ($g in $groups) {
    $p = 0; $c = 0
    foreach ($f in $g.Files) { $m = Measure-File $f.FullName $g.Kind; $p += $m.Physical; $c += $m.Code; $detail += [pscustomobject]@{ Group = $g.Name; File = $f.FullName.Substring($root.Length + 1); Physical = $m.Physical; Code = $m.Code } }
    $rows += [pscustomobject]@{ Group = $g.Name; Files = @($g.Files).Count; Physical = $p; Code = $c }
}
$rows | Format-Table -AutoSize
$app = ($rows | Where-Object { $_.Group -like 'Application*' } | Measure-Object Code -Sum).Sum
$tests = ($rows | Where-Object { $_.Group -like 'Tests*' } | Measure-Object Code -Sum).Sum
Write-Host ("Application + tests code lines (the scale figure): {0}  (application {1}, tests {2})" -f ($app + $tests), $app, $tests)
Write-Host ("Vendored libraries (not counted): " + ((Get-ChildItem "$root\web\js\lib" -Filter *.js | ForEach-Object { $_.Name }) -join ', '))
if ($Inventory) { $detail | Sort-Object Group, File | Format-Table -AutoSize }

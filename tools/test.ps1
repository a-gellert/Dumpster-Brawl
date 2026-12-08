# Dumpster Brawl - LuaJIT unit tests.
# LuaJIT: $env:LUAJIT or ..\_tools\luajit\luajit-64.exe
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$lua = if ($env:LUAJIT) { $env:LUAJIT } else { Join-Path (Split-Path -Parent $root) "_tools\luajit\luajit-64.exe" }
if (-not (Test-Path $lua)) { throw "LuaJIT not found: $lua (set `$env:LUAJIT)" }

$runner = Join-Path $root "tests\run_tests.lua"
if (-not (Test-Path $runner)) { throw "test runner not found: $runner" }

Push-Location $root
try {
    & $lua $runner
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
finally {
    Pop-Location
}
exit 0

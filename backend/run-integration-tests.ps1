param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$PytestArgs
)

$ErrorActionPreference = 'Stop'
$repositoryRoot = Split-Path -Parent $PSScriptRoot
$testEnvPath = Join-Path $repositoryRoot '.env.test'

if (-not (Test-Path $testEnvPath)) {
    throw 'Missing root .env.test. Copy .env.test.example and set a random test-only password first.'
}

$testDatabaseUrl = $null
Get-Content $testEnvPath | ForEach-Object {
    if ($_ -match '^TEST_DATABASE_URL=(.*)$') {
        $testDatabaseUrl = $matches[1]
    }
}

if (-not $testDatabaseUrl) {
    throw 'TEST_DATABASE_URL is missing from root .env.test.'
}

$env:TEST_DATABASE_URL = $testDatabaseUrl
if (-not $PytestArgs -or $PytestArgs.Count -eq 0) {
    $PytestArgs = @('tests/integration')
}

Set-Location $PSScriptRoot
$python = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
if (-not (Test-Path $python)) {
    $python = (Get-Command python).Source
}

& $python -c "import sys; assert sys.version_info[:2] == (3, 12), 'Python 3.12 is required.'"
if ($LASTEXITCODE -ne 0) {
    throw 'Integration tests require the supported Python 3.12 environment.'
}

& $python -m pytest @PytestArgs
exit $LASTEXITCODE

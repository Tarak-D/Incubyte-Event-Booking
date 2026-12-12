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

$databaseUri = [uri]$testDatabaseUrl
if (
    $databaseUri.Scheme -ne 'postgresql+psycopg' -or
    $databaseUri.Host -ne '127.0.0.1' -or
    $databaseUri.Port -ne 55432 -or
    $databaseUri.AbsolutePath.Trim('/') -ne 'eventra_seat_test' -or
    -not $databaseUri.UserInfo.StartsWith('eventra_seat_test:')
) {
    throw 'Refusing migration: TEST_DATABASE_URL is not the isolated eventra_seat_test target.'
}

$containerInfo = (docker inspect eventra-individual-seat-test-postgres | ConvertFrom-Json)[0]
$dataVolume = $containerInfo.Mounts | Where-Object {
    $_.Destination -eq '/var/lib/postgresql/data'
}
$testPort = $containerInfo.NetworkSettings.Ports.'5432/tcp' | Where-Object {
    $_.HostIp -eq '127.0.0.1' -and $_.HostPort -eq '55432'
}
if (
    -not $containerInfo.State.Running -or
    $dataVolume.Name -ne 'eventra-seat-test_eventra-individual-seat-test-data' -or
    -not $testPort -or
    $containerInfo.Config.Env -notcontains 'POSTGRES_DB=eventra_seat_test' -or
    $containerInfo.Config.Env -notcontains 'POSTGRES_USER=eventra_seat_test'
) {
    throw 'Refusing migration: the dedicated isolated test container is not running as configured.'
}

$env:DATABASE_URL = $testDatabaseUrl
$python = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
if (-not (Test-Path $python)) {
    $python = (Get-Command python).Source
}

& $python -c "import sys; assert sys.version_info[:2] == (3, 12), 'Python 3.12 is required.'"
if ($LASTEXITCODE -ne 0) {
    throw 'Migration requires the supported Python 3.12 environment.'
}

Set-Location $PSScriptRoot
& $python -m alembic upgrade 20261212_03
exit $LASTEXITCODE

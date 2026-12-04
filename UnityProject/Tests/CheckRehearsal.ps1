$ErrorActionPreference = 'Stop'
$model = Join-Path $PSScriptRoot '../Assets/Scripts/UmbrellaRehearsal.cs'
$checks = Join-Path $PSScriptRoot 'RehearsalChecks.cs'
Add-Type -Path @($model, $checks)
[RehearsalChecks]::Run()

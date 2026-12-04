param([string] $OutputPath)

$ErrorActionPreference = 'Stop'
$sourceDir = $PSScriptRoot
$packageDir = Split-Path -Parent $sourceDir
if (-not $OutputPath) { $OutputPath = Join-Path $packageDir '灯影录.exe' }

$compiler = @(
    (Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe')
    (Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe')
) | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $compiler) { throw '找不到 .NET Framework 4.x 的 C# 编译器。' }

$sources = @('Play.cs', 'Music.cs', 'Scenery.cs', 'StageUI.cs', 'StageArt.cs', 'StageMap.cs', 'MapWalk.cs', 'JourneyPlates.cs', 'JourneyPieces.cs', 'OperaSprites.cs', 'MiniOperas.cs', 'StageJourney.cs', 'StageJourneyInk.cs', 'StageWindow.cs') | ForEach-Object {
    (Get-Item -LiteralPath (Join-Path $sourceDir $_)).FullName
}
$file = [IO.Path]::GetFullPath($OutputPath)
[IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($file)) | Out-Null
$options = @('/nologo','/codepage:65001','/langversion:5','/target:winexe','/optimize+','/platform:anycpu','/r:System.Drawing.dll','/r:System.Windows.Forms.dll')
& $compiler $options "/out:$file" $sources
if ($LASTEXITCODE -ne 0) { throw '戏台编译失败。' }
Write-Output $file

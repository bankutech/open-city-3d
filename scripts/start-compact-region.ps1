param(
  [ValidateSet('dev', 'preview')]
  [string]$Mode = 'dev',
  [ValidateRange(1024,65535)]
  [int]$Port = 3000,
  [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

$Url = "http://127.0.0.1:$Port/?region=compact"
Write-Host "Starting FreeCity Compact Region ($Mode) at $Url" -ForegroundColor Cyan

if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) {
  throw "Port $Port is already in use. Choose another port, e.g. -Port 4179."
}
if ($Mode -eq 'preview' -and (!(Test-Path "$Root\dist\index.html") -or !(Test-Path "$Root\dist\models\blender\compact-region\appearance-site-registry.json"))) {
  Write-Host "Compact-region production build missing; running npm run build..." -ForegroundColor Yellow
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "Production build failed (exit $LASTEXITCODE)." }
}
$Node = (Get-Command node.exe -ErrorAction Stop).Source
$Vite = Join-Path $Root 'node_modules\vite\bin\vite.js'
if (!(Test-Path -LiteralPath $Vite)) { throw 'Dependencies missing. Run npm ci in the project first.' }
$Args = @('"' + $Vite + '"')
if ($Mode -eq 'preview') { $Args += 'preview' }
$Args += @('--host','127.0.0.1','--port',"$Port",'--strictPort')
$Server = Start-Process -FilePath $Node -ArgumentList $Args -WorkingDirectory $Root -WindowStyle Hidden -PassThru
try {
  $Deadline = (Get-Date).AddSeconds(60)
  $Ready = $false
  while ((Get-Date) -lt $Deadline -and !$Server.HasExited) {
    try {
      $Layout = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/models/blender/compact-region/appearance-site-registry.json" -TimeoutSec 3
      $Page = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 3
      if ($Layout.count -eq 650 -and $Page.StatusCode -eq 200) { $Ready = $true; break }
    } catch { Start-Sleep -Milliseconds 400 }
  }
  if (!$Ready) { throw 'Compact region did not become ready. Check the local build/port.' }
  Write-Host "Ready: $Url (650-site registry available). Press Ctrl+C to stop." -ForegroundColor Green
  if (!$NoBrowser) { Start-Process $Url | Out-Null }
  Wait-Process -Id $Server.Id
} finally {
  $Server.Refresh()
  if (!$Server.HasExited) { Stop-Process -Id $Server.Id -ErrorAction SilentlyContinue }
}

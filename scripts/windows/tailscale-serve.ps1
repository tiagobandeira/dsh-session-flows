[CmdletBinding()]
param(
  [int]$Port = 3080,
  [int]$FrontBackendPort = 3098,
  [int]$PwaPort = 8443,
  [int]$PwaBackendPort = 3090,
  [Parameter(Mandatory = $true)][string]$ResultPath
)

$ErrorActionPreference = 'Stop'
$result = [ordered]@{
  ok = $false
  dnsName = $null
  url = $null
  pwaUrl = $null
  pwaError = $null
  error = $null
}

try {
  $tailscale = 'C:\Program Files\Tailscale\tailscale.exe'
  if (-not (Test-Path -LiteralPath $tailscale)) {
    $command = Get-Command tailscale -ErrorAction SilentlyContinue
    if ($null -eq $command) { throw 'Tailscale CLI was not found.' }
    $tailscale = $command.Source
  }

  $serve = & $tailscale serve --bg --yes "http://127.0.0.1:$FrontBackendPort" 2>&1
  if ($LASTEXITCODE -ne 0) {
    throw ($serve | Out-String).Trim()
  }

  $status = & $tailscale status --json 2>&1
  if ($LASTEXITCODE -ne 0) {
    throw ($status | Out-String).Trim()
  }
  $parsed = ($status | Out-String) | ConvertFrom-Json
  $dnsName = $parsed.Self.DNSName
  if (-not $dnsName) { throw 'Tailscale MagicDNS name was not available.' }
  $dnsName = $dnsName.TrimEnd('.')

  $result.ok = $true
  $result.dnsName = $dnsName
  $result.url = "https://$dnsName/"
  $pwaServe = & $tailscale serve --bg --yes --https=$PwaPort "http://127.0.0.1:$PwaBackendPort" 2>&1
  if ($LASTEXITCODE -ne 0) {
    $result.pwaError = ($pwaServe | Out-String).Trim()
  } else {
    $result.pwaUrl = "https://$dnsName`:$PwaPort/"
  }
} catch {
  $result.error = $_.Exception.Message
}

Set-Content -LiteralPath $ResultPath -Value ($result | ConvertTo-Json -Compress) -Encoding UTF8
exit 0

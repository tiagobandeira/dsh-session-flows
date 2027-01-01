[CmdletBinding()]
param(
  [int]$Port = 3080,
  [int]$FrontBackendPort = 3098,
  [Parameter(Mandatory = $true)][string]$ResultPath,
  [string]$TailscalePath = ''
)

$ErrorActionPreference = 'Stop'
$result = [ordered]@{
  ok = $false
  dnsName = $null
  url = $null
  error = $null
}

try {
  $tailscale = if ([string]::IsNullOrWhiteSpace($TailscalePath)) {
    'C:\Program Files\Tailscale\tailscale.exe'
  } else {
    $TailscalePath
  }
  if (-not (Test-Path -LiteralPath $tailscale)) {
    if (-not [string]::IsNullOrWhiteSpace($TailscalePath)) {
      throw 'Tailscale CLI was not found at the supplied path.'
    }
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
  # Removing the old desktop-only custom port is best effort: a clean
  # installation has no 8443 handler, and that error must not hide a
  # successful configuration of the default HTTPS route.
  $savedErrorActionPreference = $ErrorActionPreference
  try {
    $ErrorActionPreference = 'Continue'
    $null = & $tailscale serve --yes --https=8443 off 2>&1
  } catch {
    # An absent 8443 handler is expected on a clean installation.
  } finally {
    $ErrorActionPreference = $savedErrorActionPreference
  }
} catch {
  $result.error = $_.Exception.Message
}

$json = $result | ConvertTo-Json -Compress
$utf8NoBom = New-Object -TypeName System.Text.UTF8Encoding -ArgumentList $false
[System.IO.File]::WriteAllText($ResultPath, $json, $utf8NoBom)
exit 0

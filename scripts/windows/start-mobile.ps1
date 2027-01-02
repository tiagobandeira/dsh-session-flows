[CmdletBinding()]
param(
  [int]$Port = 3080,
  [int]$EdgeBackendPort = 3098,
  [switch]$AllowLan,
  [switch]$NoHttps
)

$ErrorActionPreference = 'Stop'
$isAdministrator = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
  [Security.Principal.WindowsBuiltInRole]::Administrator
)
if ($isAdministrator) {
  throw 'Do not run this launcher as administrator. Close this window, open Explorer, and double-click start-mobile.cmd normally. Only the separate Tailscale helper should request UAC.'
}

function Find-AppRoot {
  $candidates = @()
  if ($env:LOCALAPPDATA) {
    $candidates += Join-Path $env:LOCALAPPDATA 'Programs\DeepSeek Harness'
  }
  $candidates += 'C:\Program Files\DeepSeek Harness'
  $candidates += 'C:\Program Files (x86)\DeepSeek Harness'
  foreach ($candidate in $candidates) {
    if (Test-Path -LiteralPath (Join-Path $candidate 'DeepSeek Harness.exe')) { return $candidate }
  }
  foreach ($user in Get-ChildItem -LiteralPath 'C:\Users' -Directory -ErrorAction SilentlyContinue) {
    $candidate = Join-Path $user.FullName 'AppData\Local\Programs\DeepSeek Harness'
    if (Test-Path -LiteralPath (Join-Path $candidate 'DeepSeek Harness.exe')) { return $candidate }
  }
  return $null
}

function Find-TailscaleAddress {
  try {
    foreach ($nic in [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) {
      if ($nic.OperationalStatus -ne [System.Net.NetworkInformation.OperationalStatus]::Up) { continue }
      if ($nic.Name -notlike '*Tailscale*' -and $nic.Description -notlike '*Tailscale*') { continue }
      foreach ($address in $nic.GetIPProperties().UnicastAddresses) {
        if ($address.Address.AddressFamily -eq [System.Net.Sockets.AddressFamily]::InterNetwork -and $address.Address.ToString() -like '100.*') {
          return $address.Address.ToString()
        }
      }
    }
  } catch {
    return $null
  }
  return $null
}

function Find-LanAddress {
  try {
    foreach ($nic in [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) {
      if ($nic.OperationalStatus -ne [System.Net.NetworkInformation.OperationalStatus]::Up) { continue }
      if ($nic.Name -like '*Tailscale*' -or $nic.Description -like '*Tailscale*') { continue }
      if ($nic.NetworkInterfaceType -eq [System.Net.NetworkInformation.NetworkInterfaceType]::Loopback) { continue }
      $properties = $nic.GetIPProperties()
      if ($null -eq $properties.GatewayAddresses -or $properties.GatewayAddresses.Count -eq 0) { continue }
      foreach ($address in $properties.UnicastAddresses) {
        if ($address.Address.AddressFamily -ne [System.Net.Sockets.AddressFamily]::InterNetwork) { continue }
        $value = $address.Address.ToString()
        if ($value -like '169.254.*' -or $value -like '100.*') { continue }
        return $value
      }
    }
  } catch {
    return $null
  }
  return $null
}

$appRoot = Find-AppRoot
$exe = Join-Path $appRoot 'DeepSeek Harness.exe'
$bin = Join-Path $appRoot 'resources\app.asar\dsh\node_modules\@deepseek-ai\dsh\lib\bin.js'
if ($null -eq $appRoot -or -not (Test-Path -LiteralPath $exe)) {
  throw 'DeepSeek Harness installation was not found.'
}

# Keep the same DSH data directory as the user who owns the installation,
# even if the launcher happened to be started from an elevated shell.
if ($appRoot -match '^C:\\Users\\([^\\]+)\\AppData\\Local\\Programs\\DeepSeek Harness$') {
  $ownerHome = "C:\Users\$($Matches[1])"
  $ownerDshHome = Join-Path $ownerHome '.dsh'
  if (-not (Test-Path -LiteralPath (Join-Path $ownerDshHome 'profiles\web'))) {
    $ownerDshHome = $null
  }
} else {
  $ownerHome = $env:USERPROFILE
  $ownerDshHome = $null
}
if ($ownerDshHome) {
  if (-not $env:DSH_HOME) {
    $env:DSH_HOME = $ownerDshHome
  } elseif (-not (Test-Path -LiteralPath (Join-Path $env:DSH_HOME 'profiles\web'))) {
    $env:DSH_HOME = $ownerDshHome
  }
}

if (Get-Process -Name 'DeepSeek Harness' -ErrorAction SilentlyContinue) {
  throw 'A DeepSeek Harness Web or Desktop host is already running. If you are already using DSH Web, do not run this helper: in the plugin use Open PWA for an already-public host, or Enable remote device to hand off a local-only host. The helper starts a separate Web host for the Desktop-first setup; it is not an enable-mobile switch. To restart the current Web host (which interrupts its sessions), run restart-mobile.cmd.'
}
$listener = $null
try {
  $listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
} catch {
  $listener = $null
}
if ($listener) {
  $owners = ($listener | Select-Object -ExpandProperty OwningProcess -Unique) -join ', '
  throw "Port $Port is already in use by PID $owners. Run stop-mobile.cmd to stop the current DSH Web, or restart-mobile.cmd to stop and start it again."
}

$bindHost = $null
$browserUrl = $null
$pwaUrl = $null
$serveResult = $null
$appArguments = @()
if ($AllowLan) {
  $bindHost = Find-LanAddress
  if (-not $bindHost) { throw 'No LAN IPv4 address was found.' }
  $browserUrl = "http://${bindHost}:$Port/"
  Write-Warning 'LAN mode is plain HTTP. Use it only on a trusted network.'
} else {
  $tailscaleAddress = Find-TailscaleAddress
  if (-not $tailscaleAddress) {
    throw 'Tailscale is not connected. Connect the Tailscale client on this PC, or pass -AllowLan for a plain-HTTP LAN listener.'
  }

  $httpsReady = $false
  if (-not $NoHttps) {
    $stateHome = if ($ownerDshHome) { $ownerDshHome } elseif ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $env:USERPROFILE '.dsh' }
    $resultPath = Join-Path $stateHome 'profiles\web\.tailscale-serve.json'
    $helper = Join-Path $PSScriptRoot 'tailscale-serve.ps1'
    if (Test-Path -LiteralPath $resultPath) { Remove-Item -LiteralPath $resultPath -Force }
    if (Test-Path -LiteralPath $helper) {
      $argumentLine = "-NoProfile -ExecutionPolicy Bypass -File `"$helper`" -Port $Port -FrontBackendPort $EdgeBackendPort -ResultPath `"$resultPath`""
      try {
        $null = Start-Process -FilePath 'powershell.exe' -Verb RunAs -Wait -PassThru -ArgumentList $argumentLine
      } catch {
        Write-Warning "Tailscale Serve setup was not completed: $($_.Exception.Message)"
      }
    }
    if (Test-Path -LiteralPath $resultPath) {
      try {
        $serveResult = Get-Content -LiteralPath $resultPath -Raw | ConvertFrom-Json
        if ($serveResult.ok -and $serveResult.dnsName) {
          $bindHost = '127.0.0.1'
          $browserUrl = "https://$($serveResult.dnsName)/"
          $pwaUrl = "${browserUrl}session-flows-app/"
          $appArguments = @('--public-url', $browserUrl, '--trusted-host', $serveResult.dnsName)
          $httpsReady = $true
        } else {
          Write-Warning "Tailscale Serve HTTPS was not configured: $($serveResult.error)"
        }
      } catch {
        Write-Warning "Could not read the Tailscale Serve result: $($_.Exception.Message)"
      }
    } else {
      Write-Warning 'Tailscale Serve did not return a result.'
    }
  }

  if (-not $httpsReady) {
    $bindHost = $tailscaleAddress
    $browserUrl = "http://${tailscaleAddress}:$Port/"
    Write-Warning 'Using HTTP over the Tailscale private network. Traffic is encrypted by Tailscale, but the complete PWA install needs HTTPS.'
  }
}

Write-Host ''
Write-Host "DSH Web profile: $browserUrl"
if ($pwaUrl) {
  Write-Host "Session flows PWA: $pwaUrl"
}
Write-Host 'The PC browser should open the tokenized startup URL from the terminal output.'
Write-Host 'In the Web app, open Settings -> Remote connection to create the QR code or approve a pairing request.'
Write-Host 'The phone can use the DSH Web UI or the PWA route; use Session flows -> Abrir PWA in the plugin for its link and QR.'
Write-Host 'This helper is optional: if DSH Web is already running and public, the plugin needs no script. It only starts a separate Web host for the Desktop-first mobile setup.'
Write-Host 'Do not run the Desktop app and this Web host against the same Sessions at the same time.'
Write-Host 'To stop the Web host later, run stop-mobile.cmd. To restart it, run restart-mobile.cmd.'
Write-Host ''

$env:ELECTRON_RUN_AS_NODE = '1'
$env:DSH_SESSION_FLOWS_EDGE_PORT = "$EdgeBackendPort"
Set-Location $(if ($ownerHome) { $ownerHome } else { $env:USERPROFILE })
& $exe $bin --profile web --host $bindHost --port $Port @appArguments
exit $LASTEXITCODE

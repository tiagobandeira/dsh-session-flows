[CmdletBinding()]
param(
  [int]$Port = 3080
)

$ErrorActionPreference = 'Stop'

$isAdministrator = $false
try {
  $isAdministrator = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
    [Security.Principal.WindowsBuiltInRole]::Administrator
  )
} catch {
  $isAdministrator = $false
}
if (-not $isAdministrator) {
  $scriptPath = $PSCommandPath
  if (-not $scriptPath) { $scriptPath = $MyInvocation.MyCommand.Path }
  $argumentLine = "-NoProfile -ExecutionPolicy Bypass -File `"$scriptPath`" -Port $Port"
  try {
    $elevated = Start-Process -FilePath 'powershell.exe' -Verb RunAs -Wait -PassThru -ArgumentList $argumentLine
    exit $elevated.ExitCode
  } catch {
    Write-Error "Could not request elevation to stop the DSH Web: $($_.Exception.Message)"
    exit 1
  }
}

$listeners = $null
try {
  $listeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop
} catch {
  $listeners = $null
}

if ($null -eq $listeners -or @($listeners).Count -eq 0) {
  Write-Host "No DSH Web listener was found on port $Port."
  exit 0
}

$stopped = 0
foreach ($listener in @($listeners)) {
  $processId = $listener.OwningProcess
  $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
  if ($null -eq $process) { continue }
  if ($process.ProcessName -notmatch '^(DeepSeek Harness|node|electron|dsh)$') {
    Write-Warning "PID $processId is $($process.ProcessName), not the DSH Web host. Leaving it running."
    continue
  }
  Stop-Process -Id $processId -Force -ErrorAction Stop
  Write-Host "Stopped DSH Web process $($process.ProcessName) (PID $processId)."
  $stopped += 1
}

if ($stopped -eq 0) {
  Write-Host 'No DSH Web process was stopped.'
}
exit 0

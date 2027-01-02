/** Generate a Windows launcher for a public DSH Web host. */

import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { withPublicFlags } from './remote-args.js'

const PS1_NAME = 'dsh-web-https.ps1'
const CMD_NAME = 'dsh-web-https.cmd'
const ENV_NAMES = [
  'DSH_HOME',
  'DSH_PROFILE',
  'DSH_PROFILE_DIR',
  'DSH_INSTALL_DIR',
  'DSH_NODE_EXECUTABLE',
]

export function buildRemoteLauncherScripts({ config, dnsName, env = process.env }) {
  const publicUrl = `https://${dnsName}/`
  const hostArgs = withPublicFlags(config.launchArgs, publicUrl, dnsName)
  const lines = ["$ErrorActionPreference = 'Stop'"]
  for (const name of ENV_NAMES) {
    const value = env[name]
    if (typeof value === 'string' && value !== '') {
      lines.push(`$env:${name} = ${psQuote(value)}`)
    }
  }
  lines.push(`$env:DSH_SESSION_FLOWS_EDGE_PORT = ${psQuote(String(config.edgePort))}`)
  if (config.electron) lines.push("$env:ELECTRON_RUN_AS_NODE = '1'")
  lines.push('Remove-Item Env:DSH_WEB_URL -ErrorAction SilentlyContinue')
  lines.push(`Set-Location -LiteralPath ${psQuote(config.cwd)}`)
  lines.push(`& ${psQuote(config.execPath)} ${hostArgs.map(psQuote).join(' ')}`)
  lines.push('exit $LASTEXITCODE')
  const powershell = `${lines.join('\r\n')}\r\n`
  const command = [
    '@echo off',
    'setlocal',
    `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0${PS1_NAME}"`,
    'if errorlevel 1 pause',
    'endlocal',
    '',
  ].join('\r\n')
  return { publicUrl, hostArgs, powershell, command, ps1Name: PS1_NAME, cmdName: CMD_NAME }
}

export function writeRemoteLauncher({ config, dnsName, env = process.env, desktopDirectory }) {
  const scripts = buildRemoteLauncherScripts({ config, dnsName, env })
  mkdirSync(config.paths.stateDirectory, { recursive: true })
  const ps1Path = path.join(config.paths.stateDirectory, scripts.ps1Name)
  const cmdPath = path.join(config.paths.stateDirectory, scripts.cmdName)
  // A BOM lets Windows PowerShell read non-ASCII user paths correctly.
  writeFileSync(ps1Path, `\ufeff${scripts.powershell}`, 'utf8')
  writeFileSync(cmdPath, scripts.command, 'utf8')

  if (config.createShortcut !== true) {
    return { ps1Path, cmdPath, shortcutPath: null }
  }

  const profile = String(env.DSH_PROFILE || 'web').replace(/[<>:"/\\|?*]/g, '_').replace(/[. ]+$/g, '') || 'web'
  const shortcutName = `DSH Web HTTPS (${profile}).lnk`
  const desktopExpression = desktopDirectory === undefined
    ? "[Environment]::GetFolderPath('Desktop')"
    : psQuote(path.resolve(desktopDirectory))
  const createShortcut = [
    "$ErrorActionPreference = 'Stop'",
    `$desktop = ${desktopExpression}`,
    '$ws = New-Object -ComObject WScript.Shell',
    `$lnk = $ws.CreateShortcut((Join-Path $desktop ${psQuote(shortcutName)}))`,
    `$lnk.TargetPath = ${psQuote(cmdPath)}`,
    `$lnk.WorkingDirectory = ${psQuote(config.cwd)}`,
    "$lnk.Description = 'Start DSH Web over Tailscale HTTPS'",
    '$lnk.Save()',
  ].join('; ')
  const result = spawnSync('powershell.exe', [
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-Command',
    createShortcut,
  ], {
    encoding: 'utf8',
    windowsHide: true,
  })
  if (result.error) throw result.error
  if (result.status !== 0) {
    throw new Error(`could not create the Desktop shortcut: ${(result.stderr || result.stdout || '').trim()}`)
  }
  return {
    ps1Path,
    cmdPath,
    shortcutPath: desktopDirectory === undefined
      ? null
      : path.join(path.resolve(desktopDirectory), shortcutName),
  }
}

function psQuote(value) {
  return `'${String(value).replace(/'/g, "''")}'`
}

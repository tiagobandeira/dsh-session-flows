/** Host-side helpers for the "Ativar dispositivo remoto" handoff. */

import { execFile, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { withPublicFlags } from './remote-args.js'

const execFileAsync = promisify(execFile)
const RUNNER_PATH = fileURLToPath(new URL('./remote-activation-runner.mjs', import.meta.url))
const TAILSCALE_HELPER_PATH = fileURLToPath(new URL('../scripts/windows/tailscale-serve.ps1', import.meta.url))
const ACTIVE_PHASES = new Set([
  'starting',
  'checking-tailscale',
  'configuring-tailscale',
  'restarting',
  'starting-host',
  'rollback',
])
const ACTIVE_WINDOW_MS = 10 * 60 * 1000

export function remoteActivationPaths(flowsDirectory) {
  const stateDirectory = path.join(flowsDirectory, '.state')
  return {
    stateDirectory,
    statePath: path.join(stateDirectory, 'remote-activation.json'),
    configPath: path.join(stateDirectory, 'remote-activation.config.json'),
    serveResultPath: path.join(stateDirectory, 'remote-tailscale.json'),
    logPath: path.join(stateDirectory, 'remote-activation.log'),
  }
}

export async function readRemoteActivationState(flowsDirectory) {
  const paths = remoteActivationPaths(flowsDirectory)
  try {
    const value = JSON.parse(await readFile(paths.statePath, 'utf8'))
    return value !== null && typeof value === 'object' ? value : null
  } catch {
    return null
  }
}

export function isRemoteActivationActive(state, now = Date.now()) {
  if (state === null || typeof state !== 'object' || !ACTIVE_PHASES.has(state.phase)) return false
  const timestamp = Date.parse(typeof state.updatedAt === 'string' ? state.updatedAt : state.startedAt)
  return Number.isFinite(timestamp) && now - timestamp < ACTIVE_WINDOW_MS
}

/**
 * Inspect the local Tailscale client without elevating. Tailscale Serve needs
 * elevation, but reporting status should not open a UAC prompt by itself.
 */
export async function detectTailscale({ timeoutMs = 6000 } = {}) {
  const executable = tailscaleExecutable()
  const tailscaleAddress = findTailscaleInterface()
  let executableKnown = process.platform === 'win32' ? existsSync(executable) : true
  let connected = false
  let dnsName = null
  let source = 'none'
  let backendState = null
  let detail = null

  try {
    const { stdout } = await execFileAsync(executable, ['status', '--json'], {
      timeout: timeoutMs,
      maxBuffer: 4 * 1024 * 1024,
      windowsHide: true,
    })
    executableKnown = true
    const parsed = JSON.parse(stdout)
    backendState = typeof parsed?.BackendState === 'string' ? parsed.BackendState : null
    const rawDns = typeof parsed?.Self?.DNSName === 'string' ? parsed.Self.DNSName : ''
    dnsName = rawDns.replace(/\.$/, '') || null
    if (backendState === 'Running') {
      connected = true
      source = 'cli'
    } else {
      detail = backendState ?? 'not-connected'
    }
  } catch (error) {
    const code = error?.code
    if (code === 'ENOENT' || code === 'ENOTFOUND') executableKnown = false
    detail = error?.stderr?.trim?.() || error?.message || 'inspection-failed'
  }

  if (!connected && tailscaleAddress) {
    connected = true
    source = 'interface'
    detail = null
  }

  const installed = executableKnown || tailscaleAddress !== null
  let reason = null
  if (!executableKnown) reason = 'tailscale-cli-not-found'
  else if (!connected) reason = 'not-connected'
  else if (source === 'cli' && !dnsName) reason = 'magic-dns-unavailable'
  const ready = executableKnown && connected && (source === 'interface' || dnsName !== null)

  return {
    installed,
    connected,
    dnsName,
    source,
    ready,
    reason,
    backendState,
    interfaceAddress: tailscaleAddress,
    ...(detail === null ? {} : { detail: String(detail).slice(0, 500) }),
  }
}

export async function startRemoteActivation({ flowsDirectory, ctx, logger, createShortcut = false }) {
  const paths = remoteActivationPaths(flowsDirectory)
  await mkdir(paths.stateDirectory, { recursive: true })

  const origin = new URL(ctx.webServer.getOrigin())
  const port = Number(origin.port)
    || (origin.protocol === 'https:' ? 443 : 80)
  const edgePort = Number(process.env.DSH_SESSION_FLOWS_EDGE_PORT ?? 3098)
  const electron = Boolean(
    process.versions.electron
    || process.env.ELECTRON_RUN_AS_NODE === '1'
    || /DeepSeek Harness\.exe$/i.test(process.execPath),
  )
  const startedAt = new Date().toISOString()
  const config = {
    version: 1,
    pid: process.pid,
    host: origin.hostname,
    port,
    edgePort,
    execPath: process.execPath,
    launchArgs: process.argv.slice(1),
    cwd: process.cwd(),
    electron,
    createShortcut: createShortcut === true,
    paths,
    tailscaleHelperPath: TAILSCALE_HELPER_PATH,
    startedAt,
  }
  await writeFile(paths.configPath, JSON.stringify(config, null, 2), { mode: 0o600 })
  await writeFile(paths.statePath, JSON.stringify({
    phase: 'starting',
    startedAt,
    updatedAt: startedAt,
  }), { mode: 0o600 })

  const env = { ...process.env }
  if (electron) env.ELECTRON_RUN_AS_NODE = '1'
  const child = spawn(process.execPath, [RUNNER_PATH, paths.configPath], {
    cwd: process.cwd(),
    env,
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  })
  child.on('error', (error) => {
    logger?.error?.(`session-flows: remote activation helper failed to start: ${error instanceof Error ? error.message : String(error)}`)
    void writeFile(paths.statePath, JSON.stringify({
      phase: 'error',
      code: 'helper-start-failed',
      startedAt,
      updatedAt: new Date().toISOString(),
    }), { mode: 0o600 })
  })
  child.unref()
  return { pid: child.pid, paths }
}

export function buildManualRemoteActivation({ tailscale, edgePort }) {
  const authority = tailscale?.dnsName || '<machine>.<tailnet>.ts.net'
  const publicUrl = `https://${authority}/`
  const args = withPublicFlags(process.argv.slice(1), publicUrl, authority)
  const hostCommand = [process.execPath, ...args].map(shellQuote).join(' ')
  return {
    publicUrl,
    tailscaleServe: `tailscale serve --bg --yes http://127.0.0.1:${edgePort}`,
    hostCommand,
  }
}

function tailscaleExecutable() {
  if (process.platform === 'win32') {
    const candidates = [
      process.env.ProgramFiles && path.join(process.env.ProgramFiles, 'Tailscale', 'tailscale.exe'),
      process.env['ProgramFiles(x86)'] && path.join(process.env['ProgramFiles(x86)'], 'Tailscale', 'tailscale.exe'),
      process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Tailscale', 'tailscale.exe'),
    ].filter(Boolean)
    for (const candidate of candidates) {
      if (existsSync(candidate)) return candidate
    }
    return 'tailscale'
  }
  return 'tailscale'
}

function findTailscaleInterface() {
  try {
    for (const [name, addresses] of Object.entries(os.networkInterfaces())) {
      if (!/tailscale/i.test(name)) continue
      for (const address of addresses ?? []) {
        if (address.family === 'IPv4' && address.address.startsWith('100.')) return address.address
      }
    }
  } catch {
    // Status inspection is best effort; the helper reports the authoritative
    // Tailscale error before it touches the current Host.
  }
  return null
}

function shellQuote(value) {
  if (/^[A-Za-z0-9_./:@%+=,-]+$/.test(value)) return value
  return `'${String(value).replace(/'/g, "'\\''")}'`
}

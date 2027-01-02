#!/usr/bin/env node
/**
 * Detached helper for "Ativar dispositivo remoto".
 *
 * It runs outside the DSH Host. It may stop the current Host and start a new
 * one, but only after Tailscale Serve was configured successfully. A failed
 * Tailscale step therefore leaves the current session untouched.
 */

import { spawn, spawnSync } from 'node:child_process'
import {
  appendFileSync,
  existsSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import net from 'node:net'

import { withPublicFlags } from './remote-args.js'
import { writeRemoteLauncher } from './remote-launcher.js'
import { parseRemoteServeResult } from './remote-serve.js'

const configPath = process.argv[2]
const config = JSON.parse(readFileSync(configPath, 'utf8'))
const startedAt = typeof config.startedAt === 'string' ? config.startedAt : new Date().toISOString()
const paths = config.paths
const host = config.host
const probeHosts = host === 'localhost'
  ? ['127.0.0.1', '::1']
  : [host]
const port = Number(config.port)
const edgePort = Number(config.edgePort)

function log(message) {
  try {
    appendFileSync(paths.logPath, `[${new Date().toISOString()}] ${message}\n`)
  } catch {
    // The helper must not hide the original outcome if its optional log
    // cannot be written.
  }
}

function writeStatus(phase, extra = {}) {
  writeFileSync(paths.statePath, JSON.stringify({
    phase,
    startedAt,
    updatedAt: new Date().toISOString(),
    ...extra,
  }, null, 2))
}

function fail(code, extra = {}) {
  log(`error ${code}${extra.detail ? `: ${extra.detail}` : ''}`)
  writeStatus('error', { code, ...extra })
  process.exit(1)
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function readServeResult() {
  try {
    const value = parseRemoteServeResult(readFileSync(paths.serveResultPath, 'utf8'))
    if (value?.ok === true && typeof value.dnsName === 'string' && value.dnsName.trim() !== '') {
      return value.dnsName.trim().replace(/\.$/, '')
    }
    return null
  } catch {
    return null
  }
}

function readServeFailure() {
  try {
    const value = parseRemoteServeResult(readFileSync(paths.serveResultPath, 'utf8'))
    return typeof value?.error === 'string' ? value.error : ''
  } catch {
    return ''
  }
}

function psQuote(value) {
  return `'${String(value).replace(/'/g, "''")}'`
}

function encodePowerShell(script) {
  return Buffer.from(script, 'utf16le').toString('base64')
}

function configureTailscale() {
  if (!existsSync(config.tailscaleHelperPath)) {
    fail('tailscale-helper-missing')
  }
  try {
    unlinkSync(paths.serveResultPath)
  } catch {
    // No previous result is normal.
  }
  writeStatus('configuring-tailscale')
  const inner = [
    "$ErrorActionPreference='Stop'",
    `& ${psQuote(config.tailscaleHelperPath)} -Port ${port} -FrontBackendPort ${edgePort} -ResultPath ${psQuote(paths.serveResultPath)}`,
  ].join('\n')
  const encoded = encodePowerShell(inner)
  const outer = [
    `$p = Start-Process -FilePath 'powershell.exe' -Verb RunAs -Wait -PassThru -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-EncodedCommand',${psQuote(encoded)}`,
    'exit $p.ExitCode',
  ].join('\n')
  const result = spawnSync('powershell.exe', [
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-Command',
    outer,
  ], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 5 * 60 * 1000,
  })
  if (result.error) {
    fail('tailscale-setup-failed', { detail: result.error.message })
  }
  if (result.status !== 0) {
    fail(
      classifyTailscaleFailure(`${result.stderr ?? ''}\n${result.stdout ?? ''}`),
      { detail: `${result.stderr ?? result.stdout ?? ''}`.trim().slice(0, 500) },
    )
  }
}

function classifyTailscaleFailure(text) {
  const value = String(text ?? '')
  if (/cancel|elevation|UAC|operation was canceled|operation was cancelled/i.test(value)) {
    return 'tailscale-setup-cancelled'
  }
  if (/not connected|not logged|NeedsLogin|Stopped|not running|backend/i.test(value)) {
    return 'tailscale-not-connected'
  }
  if (/MagicDNS|DNSName|dns name/i.test(value)) {
    return 'magic-dns-unavailable'
  }
  if (/not found|ENOENT|Tailscale CLI/i.test(value)) {
    return 'tailscale-not-installed'
  }
  return 'tailscale-setup-failed'
}

function tailscaleReady() {
  // Configure Serve on every activation. A cached DNS result cannot prove that
  // the Tailscale Serve rule still points at this profile's edge proxy.
  configureTailscale()
  const result = readServeResult()
  if (result === null) {
    const detail = readServeFailure()
    fail(classifyTailscaleFailure(detail), { ...(detail ? { detail } : {}) })
  }
  return result
}

function stopCurrentHost() {
  if (process.platform === 'win32') {
    const result = spawnSync('taskkill.exe', ['/PID', String(config.pid), '/F'], {
      encoding: 'utf8',
      windowsHide: true,
    })
    if (result.error) throw result.error
  } else {
    try {
      process.kill(Number(config.pid), 'SIGTERM')
    } catch (error) {
      if (error?.code !== 'ESRCH') throw error
    }
  }
}

function launchHost(args) {
  const env = { ...process.env }
  delete env.DSH_WEB_URL
  if (config.electron) env.ELECTRON_RUN_AS_NODE = '1'
  env.DSH_SESSION_FLOWS_EDGE_PORT = String(edgePort)
  const child = spawn(config.execPath, args, {
    cwd: config.cwd,
    env,
    detached: true,
    // The Host prints its tokenized startup URL to stdout. Never persist that
    // credential in a helper log; DSH opens the new window itself.
    stdio: 'ignore',
    windowsHide: true,
  })
  child.on('error', (error) => {
    log(`failed to launch host: ${error.message}`)
  })
  child.unref()
  log(`launched host pid=${child.pid ?? 'unknown'}`)
  return child
}

function portOpenOn(targetHost) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: targetHost, port })
    let settled = false
    const finish = (value) => {
      if (settled) return
      settled = true
      socket.destroy()
      resolve(value)
    }
    socket.setTimeout(1500)
    socket.once('connect', () => finish(true))
    socket.once('timeout', () => finish(false))
    socket.once('error', () => finish(false))
  })
}

async function portOpen() {
  const results = await Promise.all(probeHosts.map(portOpenOn))
  return results.some(Boolean)
}

async function waitForPort(open, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await portOpen() === open) return true
    await sleep(300)
  }
  return await portOpen() === open
}

function killSpawnedHost(child) {
  if (child?.pid === undefined) return
  if (process.platform === 'win32') {
    spawnSync('taskkill.exe', ['/PID', String(child.pid), '/F'], {
      encoding: 'utf8',
      windowsHide: true,
    })
  } else {
    try {
      process.kill(child.pid, 'SIGKILL')
    } catch {
      // Best effort while rolling back.
    }
  }
}

async function main() {
  log('activation started')
  writeStatus('checking-tailscale')
  const dnsName = tailscaleReady()
  const publicUrl = `https://${dnsName}/`

  if (config.createShortcut === true) {
    try {
      const shortcut = writeRemoteLauncher({ config, dnsName, env: process.env })
      log(`launcher created: ${shortcut.shortcutPath ?? shortcut.cmdPath}`)
    } catch (error) {
      fail('shortcut-failed', { detail: error instanceof Error ? error.message : String(error) })
    }
  }

  writeStatus('restarting', { dnsName })
  try {
    stopCurrentHost()
  } catch (error) {
    fail('host-stop-failed', { detail: error instanceof Error ? error.message : String(error) })
  }
  if (!await waitForPort(false, 20_000)) {
    fail('host-stop-failed', { detail: 'the previous DSH Web port did not close' })
  }

  writeStatus('starting-host', { dnsName })
  const nextArgs = withPublicFlags(config.launchArgs, publicUrl, dnsName)
  const next = launchHost(nextArgs)
  if (await waitForPort(true, 45_000)) {
    writeStatus('started', { dnsName })
    log('new host ready')
    process.exit(0)
  }

  killSpawnedHost(next)
  await waitForPort(false, 10_000)
  writeStatus('rollback', { dnsName })
  const previous = launchHost(config.launchArgs)
  if (await waitForPort(true, 45_000)) {
    writeStatus('error', {
      code: 'host-start-failed',
      detail: 'the HTTPS host did not become ready; the previous host was restarted',
      dnsName,
    })
    log('rollback host ready')
    process.exit(1)
  }
  killSpawnedHost(previous)
  writeStatus('error', {
    code: 'rollback-failed',
    detail: 'neither the HTTPS host nor the previous host became ready',
    dnsName,
  })
  log('rollback failed')
  process.exit(1)
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error)
  log(`unexpected error: ${message}`)
  try {
    writeStatus('error', {
      code: 'remote-activation-failed',
      detail: message.slice(0, 500),
    })
  } catch {
    // Nothing else can safely report the failure.
  }
  process.exit(1)
})

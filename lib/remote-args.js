/**
 * Build the launch arguments for a DSH Web host that should accept the
 * Tailscale HTTPS authority. The new host keeps the current profile and
 * listener, adds the public advertisement, and is allowed to open its own
 * browser window so the user lands on the HTTPS entry.
 *
 * @param {string[]} args Arguments after the CLI script (normally
 *   `process.argv.slice(1)`).
 * @param {string} publicUrl Public HTTPS root ending in `/`.
 * @param {string} trustedHost MagicDNS authority without a trailing dot.
 * @returns {string[]}
 */
export function withPublicFlags(args, publicUrl, trustedHost) {
  return [
    ...args.filter(argument => argument !== '--no-open'),
    '--public-url',
    publicUrl,
    '--trusted-host',
    trustedHost,
  ]
}

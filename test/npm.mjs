import { spawnSync } from "node:child_process"

/**
 * Run npm the way this platform actually spells it.
 *
 * npm is a shell script on POSIX and npm.cmd on Windows, and child_process cannot execute the
 * .cmd shim without a shell: asking for "npm" there fails with ENOENT, which the caller then
 * reports as "npm pack failed: undefined". When the suite is started by npm itself, npm_execpath
 * already names the JavaScript entry, so the same npm runs under this node with the arguments
 * passed through untouched — no shell, nothing to quote.
 */
export function spawnNpm(args, settings) {
  const options = Object.assign({ encoding: "utf8" }, settings || {})
  const entry = process.env.npm_execpath
  if (entry && /\.(c|m)?js$/.test(entry)) return spawnSync(process.execPath, [entry].concat(args), options)
  const windows = process.platform === "win32"
  return spawnSync(windows ? "npm.cmd" : "npm", args, Object.assign({ shell: windows }, options))
}

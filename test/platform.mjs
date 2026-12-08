import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"

/**
 * What this machine can actually do, asked as a capability rather than a platform name.
 *
 * Two different things make a test unportable, and they are not the same question:
 *
 * - Windows has no POSIX signal delivery or file modes, whatever the test would like. That is
 *   `POSIX`, and it is a platform fact.
 * - Creating a symlink or starting a Linux shell depends on privileges, installed features, and
 *   the host: a Windows box in Developer Mode can link, and a Windows box with WSL can run bash.
 *   Guessing from `process.platform` would skip work this machine could do, or run work it cannot.
 *
 * So each probe asks for the capability once, at module load, and the test either runs or is
 * skipped with the reason. A skip is visible in the test report; a failure that means "not here"
 * is not, and it costs every reader the same investigation.
 */

export const POSIX = process.platform !== "win32"

/** Whether this host will let an ordinary process create a symbolic link. */
export const SYMLINKS = (function () {
  const dir = mkdtempSync(join(tmpdir(), "ag-symlink-probe-"))
  try {
    writeFileSync(join(dir, "target"), "")
    symlinkSync(join(dir, "target"), join(dir, "link"))
    return true
  } catch (error) {
    return false
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
  }
})()

/**
 * The bash that can run this repository's deployment scripts, or null.
 *
 * The scripts are for a Linux server: they call systemd, a package manager, and Caddy. WSL on a
 * Windows host has a bash that answers, so asking whether bash exists is not enough - the kernel
 * name is what says whether the scripts are being run where they belong.
 */
export const LINUX_BASH = (function () {
  for (const command of ["/bin/bash", "bash"]) {
    const probe = spawnSync(command, ["-c", "uname -s"], { encoding: "utf8", timeout: 10000 })
    if (probe.status === 0 && /^linux/i.test(String(probe.stdout || "").trim())) return command
  }
  return null
})()

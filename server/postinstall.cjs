// Uzhavar Pay — postinstall hook
// Rebuilds better-sqlite3 from source on Linux (Render) so the native
// binary matches the host glibc. Skips on Windows to avoid local build
// toolchain issues; Render runs Linux so the rebuild happens there.
const { execSync } = require('child_process');
const { platform } = require('os');

if (platform() !== 'win32') {
  try {
    execSync('node-gyp rebuild --directory node_modules/better-sqlite3', {
      stdio: 'inherit',
    });
  } catch (e) {
    console.warn('better-sqlite3 source rebuild failed:', e.message);
    console.warn('Falling back to prebuilt binary (may segfault on some hosts)');
  }
}

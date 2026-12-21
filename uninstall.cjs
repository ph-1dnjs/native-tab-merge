const fs = require('node:fs');
const path = require('node:path');
const patch = require('./patch.cjs');

function uninstall(executable, userData) {
  // VS Code runs the hook using the Electron helper inside the application bundle.
  const bundle = executable.match(/^(.+?\.app\/Contents)\//)?.[1];
  const contents = !bundle || bundle.includes('/AppTranslocation/')
    ? '/Applications/Visual Studio Code.app/Contents' : bundle;
  patch(path.join(contents, 'Resources/app'), true, userData);
  fs.rmSync(path.join(userData, 'folder-tabs-color.txt'), {force:true});
}

module.exports = uninstall;
if (require.main === module && process.platform === 'darwin') {
  uninstall(process.execPath, patch.userData());
}

// CLI removal can update extensions.json without creating an .obsolete marker.
function pendingRemoval(extensionDir, id, userData) {
  const registry = path.join(path.dirname(extensionDir), 'extensions.json');
  if (!fs.existsSync(registry)) return false;
  const profiles = path.join(userData, 'User/profiles');
  const files = [registry];
  if (fs.existsSync(profiles)) {
    for (const profile of fs.readdirSync(profiles)) {
      const file = path.join(profiles, profile, 'extensions.json');
      if (fs.existsSync(file)) files.push(file);
    }
  }
  return files.every(file => !JSON.parse(fs.readFileSync(file,'utf8')).some(entry =>
    entry.identifier.id.toLowerCase() === id.toLowerCase()));
}

module.exports.onShutdown = (extensionDir, id, executable, userData) => {
  if (!pendingRemoval(extensionDir, id, userData)) return;
  // Several project windows may deactivate at the same time.
  const lock = path.join(extensionDir, '.restoring');
  try {
    fs.mkdirSync(lock);
  } catch (error) {
    if (error.code === 'EEXIST') return;
    throw error;
  }
  try { uninstall(executable, userData); }
  finally { fs.rmdirSync(lock); }
};

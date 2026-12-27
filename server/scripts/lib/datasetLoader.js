const path = require('node:path');
const { pathToFileURL } = require('node:url');

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const CLIENT_SRC_ROOT = path.resolve(REPO_ROOT, 'client', 'src');

/**
 * Safely dynamically import an ESM dataset module from client/src/.
 * Supports CommonJS backend scripts reading frontend ES modules cleanly.
 */
async function loadFrontendModule(relativeFromClientSrc) {
  const cleanRel = String(relativeFromClientSrc || '').replace(/^[/\\]+/, '');
  const resolved = path.resolve(CLIENT_SRC_ROOT, cleanRel);

  if (!resolved.startsWith(CLIENT_SRC_ROOT + path.sep)) {
    throw new Error(`Refusing to load module outside client/src: ${relativeFromClientSrc}`);
  }

  const fileUrl = pathToFileURL(resolved).href;
  return import(fileUrl);
}

module.exports = {
  REPO_ROOT,
  CLIENT_SRC_ROOT,
  loadFrontendModule
};

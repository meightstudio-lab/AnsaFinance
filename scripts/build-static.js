'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const publicDir = path.join(root, 'public');
const claspConfig = JSON.parse(fs.readFileSync(path.join(root, '.clasp.json'), 'utf8'));
const templatePath = path.join(root, 'Index.html');
let html = fs.readFileSync(templatePath, 'utf8');

function read(name) {
  return fs.readFileSync(path.join(root, name), 'utf8');
}

function replaceRequired(search, replacement, label) {
  if (!html.includes(search)) throw new Error('Static build could not find ' + label + ' in Index.html.');
  html = html.replace(search, replacement);
}

[
  ['<?!= include_(\'Styles\'); ?>', read('Styles.html'), 'Styles include'],
  ['<?!= include_(\'Modals\'); ?>', read('Modals.html'), 'Modals include'],
  ['<?!= include_(\'Logo\'); ?>', read('Logo.html'), 'Logo include']
].forEach(function(entry) {
  replaceRequired(entry[0], entry[1], entry[2]);
});

replaceRequired(
  'href="<?!= ScriptApp.getService().getUrl() ?>?asset=manifest"',
  'href="./manifest.webmanifest"',
  'manifest URL'
);
replaceRequired(
  'href="<?!= pwaIconDataUri_(\'180\') ?>"',
  'href="./apple-touch-icon.png"',
  'Apple touch icon URL'
);

const webAppDeploymentId = String(claspConfig.webAppDeploymentId || '');
if (!/^[A-Za-z0-9_-]+$/.test(webAppDeploymentId)) {
  throw new Error('Invalid Apps Script Web App deployment ID in .clasp.json.');
}
const bridgeUrl = 'https://script.google.com/macros/s/' + webAppDeploymentId + '/exec?bridge=1';
const bridgeBootstrap = [
  '<iframe id="gas-api-bridge" title="ANSA Finance secure backend bridge" src="' + bridgeUrl +
    '" aria-hidden="true" tabindex="-1" style="position:absolute;width:0;height:0;border:0;visibility:hidden"></iframe>',
  '<script>window.ANSA_PAGES_MODE = true;</script>',
  '<script src="./gas-bridge-client.js"></script>'
].join('\n');
replaceRequired(
  '<?!= include_(\'Scripts\'); ?>',
  bridgeBootstrap + '\n' + read('Scripts.html'),
  'Scripts include'
);

if (/<\?(?:!=|=)|include_\(/.test(html)) {
  throw new Error('Static output still contains unresolved Apps Script template directives.');
}

fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(path.join(publicDir, 'index.html'), html, 'utf8');
console.log('Built GitHub Pages app shell at public/index.html');

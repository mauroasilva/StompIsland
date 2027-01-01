// Is the site complete, and does it fit Cloudflare's limits?
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const SITE = path.join(__dirname, '..', 'site');
const files = fs.readdirSync(SITE, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => path.join(f.parentPath, f.name));

test('every file is under 25 MiB, and there are fewer than 1,000', () => {
  assert.ok(files.length < 1000, `${files.length} files`);
  for (const f of files) assert.ok(fs.statSync(f).size < 25 * 1024 * 1024, `${f} is too large`);
});
test('every file that a page asks for exists', () => {
  for (const page of files.filter(f => f.endsWith('.html'))) {
    const html = fs.readFileSync(page, 'utf8');
    for (const [, url] of [...html.matchAll(/(?:src|href)="([^"#]+)"/g), ...html.matchAll(/url\(([^)'"]+)\)/g)]) {
      if (/^(https?:|data:)/.test(url)) continue;
      const to = path.join(url.startsWith('/') ? SITE : path.dirname(page), url);
      assert.ok(fs.existsSync(to.endsWith(path.sep) || url.endsWith('/') ? path.join(to, 'index.html') : to), `${path.relative(SITE, page)} asks for ${url}`);
    }
  }
});
test('every script can be read by a browser', () => {
  for (const f of files.filter(f => f.endsWith('.js') && !f.includes(`${path.sep}pose${path.sep}`))) new vm.Script(fs.readFileSync(f, 'utf8'), { filename: f });
});
test('the tracker has all the files it loads while running', () => {
  for (const f of ['pose_landmark_lite.tflite', 'pose_solution_packed_assets.data', 'pose_solution_packed_assets_loader.js', 'pose_solution_simd_wasm_bin.js', 'pose_solution_simd_wasm_bin.wasm', 'pose_solution_wasm_bin.js', 'pose_solution_wasm_bin.wasm', 'pose_web.binarypb'])
    assert.ok(fs.existsSync(path.join(SITE, 'shared', 'pose', f)), f);
});

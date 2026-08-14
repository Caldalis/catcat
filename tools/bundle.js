/* 开发用：把 index.html + style.css + 所有 js 打成一个单文件。
   用法：node tools/bundle.js dist/单文件版.html
   产物是纯静态单文件，双击即玩，也可以直接丢给别人。  */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const html = read('index.html');
const css = read('style.css');

// 按 index.html 里 <script src> 出现的顺序取脚本，避免手动维护列表
const scripts = [...html.matchAll(/<script\s+src="\.\/([^"]+)"\s*><\/script>/g)].map(m => m[1]);
if (!scripts.length) throw new Error('index.html 里没找到 <script src>');

const body = /<body[^>]*>([\s\S]*?)<\/body>/i.exec(html)[1]
  .replace(/<script[\s\S]*?<\/script>/gi, '')
  .trim();

const title = process.argv[3] || (/<title>([\s\S]*?)<\/title>/i.exec(html) || [, '竹里小屋'])[1];

const js = scripts.map(f => '/* ── ' + f + ' ── */\n' + read(f)).join('\n');

const out = process.argv[2] || 'dist/single.html';
const outPath = path.isAbsolute(out) ? out : path.join(root, out);
fs.mkdirSync(path.dirname(outPath), { recursive: true });

// 不写 <html>/<head>/<body>：这个产物既能被 Artifact 包裹，也能直接用浏览器打开
fs.writeFileSync(outPath,
  '<title>' + title + '</title>\n' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' +
  '<style>\n' + css + '\n</style>\n\n' +
  body + '\n\n' +
  '<script>\n' + js + '\n</script>\n');

console.log('打包完成 → ' + outPath);
console.log('  合并了 ' + scripts.length + ' 个脚本：' + scripts.join(', '));
console.log('  大小 ' + (fs.statSync(outPath).size / 1024).toFixed(0) + ' KB');

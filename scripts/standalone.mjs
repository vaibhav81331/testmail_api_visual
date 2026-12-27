// Package the Vite build in one HTML file for opening the demo locally.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const read = path => readFileSync(path, 'utf8')
const inline = (url, type) => 'data:' + type + ';base64,' + readFileSync('dist' + url).toString('base64')
const files = readdirSync('dist/assets')
const bundle = ext => read('dist/assets/' + files.find(file => file.endsWith(ext)))
const css = bundle('.css').replace(/url\((\/assets\/[^)]+\.woff2)\)/g, (_, url) => 'url(' + inline(url, 'font/woff2') + ')')
const js = bundle('.js').replaceAll('</script', '<\\/script')
let page = read('dist/index.html')
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
  .replace(/<script [^>]*><\/script>/, () => '<script type="module">' + js + '</script>')
for (const name of ['mailbox.webp', 'coast.webp', 'flight.webp', 'favicon.svg']) {
  const url = '/' + name
  page = page.replaceAll(url, inline(url, name.endsWith('.svg') ? 'image/svg+xml' : 'image/webp'))
}
const deps = ['@fontsource-variable/inter', 'lucide-react', 'react', 'react-dom', 'scheduler']
const notices = deps.map(name => {
  const folder = 'node_modules/' + name + '/'
  const file = readdirSync(folder).find(file => file.startsWith('LICENSE'))
  return name + '\n' + read(folder + file)
}).join('\n').replaceAll('--', '–')
writeFileSync('dist/InboxFlow.html', page.replace('</html>', () => '<!--\n' + notices + '\n-->\n</html>'))

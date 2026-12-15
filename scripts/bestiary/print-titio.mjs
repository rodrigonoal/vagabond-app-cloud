import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'

const profiles = JSON.parse(readFileSync('packages/rulebook/src/titio.json', 'utf8'))
const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Titio do Doce • Bestiário de 2024</title>
<style>
@page {size:A4;margin:0}
* {box-sizing:border-box}
body {font:11.5pt/1.39 Georgia,serif;color:#212139;margin:0}
article {position:relative;width:210mm;height:297mm;padding:13mm 16mm;background:#fffcf5;break-after:page}
article:last-of-type {break-after:auto}
header,footer {display:flex;justify-content:space-between;font: bold 9.5pt Arial;letter-spacing:1.6px;color:#22605c}
header {border-bottom:1pt solid #22605c;padding-bottom:3mm}
footer {position:absolute;bottom:11mm;left:16mm;right:16mm;padding-top:3mm;border-top:1pt solid #22605c;font-size:8pt}
h1 {color:#852737;font-size:29pt;line-height:1.1;margin:7mm 0 1mm}
h2 {font: bold 11pt Arial;color:#852737;letter-spacing:1px;text-transform:uppercase;margin:5mm 0 2mm;border-bottom:1pt solid #cdb5a8;padding-bottom:1mm}
p {margin:1.5mm 0}
.kind {font:italic 13pt Georgia;color:#22605c;margin-bottom:4mm}
img {float:right;width:43mm;height:43mm;object-fit:contain;margin:5mm 0 4mm 6mm}
dl {clear:both;display:flex;background:#213e4b;color:#fff;padding:3mm 0;margin:5mm 0;align-items:center;text-align:center}
div {padding:0 3mm;flex:1}
div+div {border-left:1px solid #81959a}
div:nth-child(3){flex:5}
div:nth-child(4){flex:4}
dt {font:bold 8.5pt Arial;letter-spacing:1px;text-transform:uppercase;color:#bce6d6}
dd {margin:1mm 0 0;font-weight:bold}
strong {color:#213e4b}
.compact {font-size:10.8pt;line-height:1.32}
</style><body>`
function group(title, lines) {
  return lines.length
    ? '<h2>' +
        title +
        '</h2>' +
        lines
          .map((line) => {
            const i = line.indexOf(':')
            return '<p><strong>' + line.slice(0, i) + '</strong> · ' + line.slice(i + 2) + '</p>'
          })
          .join('')
    : ''
}
const pages = profiles.map(
  ({ key, name, kind, description, hd, hp, speed, zone, morale, traits, actions, abilities }, i) => {
    const sprite = readFileSync('apps/web/public/miniatures/titio/' + key + '.webp').toString('base64')
    const facts = [
      ['DV', hd],
      ['PV', hp],
      ['Velocidade', speed],
      ['Zona', zone],
      ['Moral', morale],
    ]
    return `<article class="${key === 'doce' ? 'compact' : ''}">
  <header><span>TITIO DO DOCE</span><span>BESTIÁRIO &nbsp; / &nbsp; ${String(i + 1).padStart(2, '0')}</span></header>
  <img src="data:image/webp;base64,${sprite}" alt=""><h1>${name}</h1><p class="kind">${kind}</p>
  <p>${description}</p><dl>${facts.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('')}</dl>
  ${traits.map(([k, v]) => '<p><strong>' + k + '</strong> · ' + v + '</p>').join('')}
  ${group('Ações', actions)}${group('Habilidades', abilities)}
  <footer><span>AVENTURA DE 2024</span><span>VAGABOND &nbsp; / &nbsp; 05-BESTIARIO.MD</span></footer>
  </article>`
  },
)
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.setContent(html + pages.join('') + '</body></html>')
  await page.evaluate(async () => {
    await Promise.all([...document.images].map((image) => image.decode()))
    for (const a of document.querySelectorAll('article')) {
      const foot = a.querySelector('footer')
      if (foot.previousElementSibling.getBoundingClientRect().bottom >= foot.getBoundingClientRect().top)
        throw Error('Overflow ' + a.querySelector('h1').textContent)
    }
  })
  await page.pdf({ path: 'docs/bestiary/titio/bestiario.pdf', printBackground: true, preferCSSPageSize: true })
} finally {
  await browser.close()
}

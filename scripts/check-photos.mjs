/* global Image, document, setTimeout, clearTimeout */
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import process from 'node:process'
import console from 'node:console'

const photos = JSON.parse(readFileSync('src/data/cafe-photos.json', 'utf8'))
const catalog = JSON.parse(readFileSync('src/data/jogja-cafes.json', 'utf8'))
const csp = readFileSync('netlify.toml', 'utf8').match(/Content-Security-Policy = "([^"]+)"/)[1]
const browser = await chromium.launch()
let failures = 0
try {
  const page = await browser.newPage()
  await page.route('https://photo-check.invalid/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      headers: { 'Content-Security-Policy': csp },
      body: '<!doctype html><html><head><title>Photo health check</title></head><body></body></html>',
    }),
  )
  await page.goto('https://photo-check.invalid/')
  for (let offset = 0; offset < catalog.length; offset += 5) {
    const batch = catalog.slice(offset, offset + 5)
    const results = await Promise.all(
      batch.map(async (cafe) => {
        const photo = photos[cafe.slug]
        if (!photo || cafe.image_path !== `external/${cafe.slug}`) return false
        return page.evaluate(
          (url) =>
            new Promise((resolve) => {
              const image = new Image()
              const timer = setTimeout(() => {
                image.src = ''
                resolve(false)
              }, 30000)
              image.onload = () => {
                clearTimeout(timer)
                resolve(image.naturalWidth > 0)
              }
              image.onerror = () => {
                clearTimeout(timer)
                resolve(false)
              }
              image.src = url
              document.body.append(image)
            }),
          photo.url,
        )
      }),
    )
    results.forEach((ok, index) => {
      if (!ok) failures++
      console.log(`${ok ? 'OK' : 'FAIL'} ${batch[index].slug}`)
    })
  }
} finally {
  await browser.close()
}
console.log(
  `${catalog.length - failures}/${catalog.length} catalog photos loaded with production CSP`,
)
process.exitCode = failures ? 1 : 0

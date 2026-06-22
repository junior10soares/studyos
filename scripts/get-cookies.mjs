import { readFileSync, writeFileSync } from 'fs'
import { chromium } from 'playwright'

const creds = JSON.parse(readFileSync(new URL('./test-account.json', import.meta.url), 'utf8'))

const browser = await chromium.launch({ headless: true })
const context = await browser.newContext()
const page = await context.newPage()

await page.goto('http://localhost:3000/login')
await page.fill('#email', creds.email)
await page.fill('#password', creds.password)
await page.click('button:has-text("Entrar")')
await page.waitForURL('http://localhost:3000/dashboard')

const cookies = await context.cookies()
const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join('; ')
writeFileSync(new URL('./cookie-header.txt', import.meta.url), cookieHeader)
console.log('Cookies salvos.')

await browser.close()

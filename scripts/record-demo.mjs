import { readFileSync } from 'fs'
import { chromium } from 'playwright'

const BASE_URL = 'http://localhost:3000'
const VIEWPORT = { width: 1280, height: 800 }
const AI_TIMEOUT = 120_000

const creds = JSON.parse(readFileSync(new URL('./test-account.json', import.meta.url), 'utf8'))

const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({
  viewport: VIEWPORT,
  recordVideo: { dir: new URL('./recordings/', import.meta.url).pathname, size: VIEWPORT },
})
const page = await context.newPage()
page.setDefaultTimeout(AI_TIMEOUT)

async function pause(ms) {
  await page.waitForTimeout(ms)
}

async function goToNav(label) {
  await page.click(`nav a:has-text("${label}")`)
}

try {
  console.log('Login...')
  await page.goto(`${BASE_URL}/login`)
  await page.fill('#email', creds.email)
  await page.fill('#password', creds.password)
  await page.click('button:has-text("Entrar")')
  await page.waitForURL(`${BASE_URL}/dashboard`)
  await page.waitForSelector('text=Olá, Estudante Demo')
  await pause(1500)

  console.log('Dashboard: iniciando Pomodoro...')
  await page.click('button:has-text("Iniciar")')
  await pause(3000)

  console.log('Planner: gerando plano de estudos (navegando pela sidebar)...')
  await goToNav('Planner')
  await page.fill('#subjects', 'Matemática, Português, Biologia')
  await page.click('button:has-text("Gerar plano de estudos")')
  await page.waitForSelector('text=/Semana 1/', { timeout: AI_TIMEOUT })
  await pause(2000)

  console.log('Dashboard: confirmando que o Pomodoro continuou contando...')
  await goToNav('Dashboard')
  await page.waitForSelector('button:has-text("Parar")')
  await pause(2000)

  console.log('Quiz: gerando e respondendo...')
  await goToNav('Quiz')
  await page.fill('#topic', 'Revolução Francesa')
  await page.click('button:has-text("Gerar quiz")')
  await page.waitForSelector('text=/^1\\./', { timeout: AI_TIMEOUT })
  const optionButtons = page.locator('button:has-text("A)")')
  const count = await optionButtons.count()
  for (let i = 0; i < count; i++) {
    await optionButtons.nth(i).click()
  }
  await page.click('button:has-text("Corrigir quiz")')
  await pause(2000)

  console.log('Essay: corrigindo redação...')
  await goToNav('Redação')
  await page.fill('#theme', 'Os desafios da educação digital no Brasil')
  await page.fill(
    '#essay',
    'A educação digital tornou-se essencial no cenário contemporâneo, especialmente após a pandemia. ' +
      'No entanto, a desigualdade no acesso à internet e a dispositivos ainda compromete o aprendizado de milhões de estudantes brasileiros. ' +
      'É fundamental que políticas públicas garantam infraestrutura adequada nas escolas e nas residências. ' +
      'Além disso, a formação de professores para o uso pedagógico da tecnologia precisa ser prioridade. ' +
      'Somente com investimento conjunto entre governo, escolas e sociedade será possível reduzir essa desigualdade e construir uma educação digital inclusiva.'
  )
  await page.click('button:has-text("Corrigir redação")')
  await page.waitForSelector('text=/\\/ 1000/', { timeout: AI_TIMEOUT })
  await pause(2000)

  console.log('Flashcards: gerando a partir de um texto...')
  await goToNav('Flashcards')
  await page.fill(
    'textarea[placeholder="Cole um texto para gerar flashcards"]',
    'A fotossíntese é o processo pelo qual plantas convertem luz solar, água e CO2 em glicose e oxigênio, ocorrendo principalmente nos cloroplastos.'
  )
  await page.click('button:has-text("Gerar flashcards")')
  await page.waitForSelector('button:has-text("Mostrar resposta")', { timeout: AI_TIMEOUT })
  await page.click('button:has-text("Mostrar resposta")')
  await pause(1000)
  await page.click('button:has-text("Bom")')
  await pause(1500)

  console.log('Coach: enviando mensagem...')
  await goToNav('Coach')
  await page.fill('input[placeholder="Digite sua mensagem..."]', 'Como está meu progresso até agora?')
  await page.click('button:has-text("Enviar")')
  await pause(15_000)

  console.log('Rooms: criando sala e enviando mensagem...')
  const roomName = `Sala de Revisão ENEM ${Date.now()}`
  await goToNav('Salas')
  await page.fill('input[placeholder="Nova sala"]', roomName)
  await page.click('button:has-text("Criar")')
  await page.click(`button:has-text("${roomName}")`)
  await pause(3000)
  await page.fill('input[placeholder="Mensagem..."]', 'Alguém disponível para revisar Matemática hoje?')
  await page.click('button:has-text("Enviar")')
  await page.waitForSelector('text=Alguém disponível para revisar Matemática hoje?')
  await pause(2000)

  console.log('Dashboard: parando o Pomodoro...')
  await goToNav('Dashboard')
  await page.click('button:has-text("Parar")')
  await pause(1500)

  console.log('OK: fluxo completo executado sem erros.')
} catch (err) {
  console.error('FALHA NA GRAVAÇÃO:', err.message)
  await page.screenshot({ path: new URL('./recordings/failure.png', import.meta.url).pathname })
  throw err
} finally {
  await context.close()
  await browser.close()
}

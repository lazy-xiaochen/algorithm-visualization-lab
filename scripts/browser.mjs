import { chromium, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { preview } from 'vite'

const mainSite = 'https://algorithm-visualization-lab.lazy-xiaochen.workers.dev/'

async function checkPagesLink(page, dir) {
  const link = page.getByRole('link', { name: /访问个人技术主站/ })
  await expect(link).toHaveAttribute('href', mainSite)
  await expect(link).toHaveAttribute('target', '_blank')
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  const initial = page.viewportSize()
  for (const width of [1366, 1041, 768, 390, 375, 320]) {
    await page.setViewportSize({ ...initial, width })
    await expect(link).toBeVisible()
    assert.ok(await page.locator('.header-inner').evaluate((el) => el.scrollWidth <= el.clientWidth),
      'Pages header overflow at ' + width)
    if (width === 390 || width === 1366)
      await page.screenshot({ path: dir + '/pages-' + width + '.png' })
  }
  await page.getByRole('button', { name: '切换到英文' }).click()
  await expect(page.getByRole('link', { name: /Visit main site/ })).toBeVisible()
  await page.getByRole('button', { name: 'Switch to Chinese' }).click()
  await page.setViewportSize(initial)
  // Intercept the new tab locally so the test never contacts the live site.
  const current = page.url()
  await page.context().route(mainSite, (route) => route.fulfill({ contentType: 'text/html', body: '' }))
  const [tab] = await Promise.all([page.waitForEvent('popup'), link.click()])
  await expect(tab).toHaveURL(mainSite)
  assert.equal(await tab.evaluate(() => window.opener === null), true)
  await tab.close()
  await expect(page).toHaveURL(current)
  console.log('PASS Pages main-site link, isolated tab and responsive navigation')
}

async function legacyRoundTrip(page, owner, dir) {
  const base = '/algorithm-visualization-lab/'
  const server = await preview({
    configFile: false,
    base,
    build: { outDir: 'dist-pages' },
    preview: { port: 0, host: '127.0.0.1' },
  })
  const oldOrigin = 'http://127.0.0.1:' + server.httpServer.address().port
  const requests = []
  page.on('request', (r) => {
    if (r.url().startsWith(oldOrigin + '/api/')) requests.push(r.method())
  })
  try {
    await page.goto(oldOrigin + base)
    await checkPagesLink(page, dir)
    await page.goto(oldOrigin + base + '#course/heap')
    await page.getByLabel('我的笔记').fill('from old site')
    await page.getByText('标记为已学完').click()
    await page.goto(oldOrigin + base + '#me')
    const file = dir + '/learning.json'
    const download = page.waitForEvent('download')
    await page.getByText('导出学习数据').click()
    await (await download).saveAs(file)
    await page.reload()
    await page.locator('.filters').waitFor()
    assert.equal(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem('algorithm-visualization-lab/v1/learning')).notes.heap,
      ),
      'from old site',
    )
    assert.deepEqual(requests, [])
    const root = new URL(owner.url()).origin
    await owner.goto(root + '/#admin')
    const upload = owner.locator('.transfer input[type=file]')
    await upload.setInputFiles(file)
    await owner.getByText('学习数据合并预览').waitFor()
    const confirm = owner.getByText('确认合并')
    const merged = owner.waitForResponse((r) => r.url().endsWith('/admin/study') && r.status() === 200)
    await confirm.click()
    await merged
    await owner.waitForEvent('load')
    await upload.setInputFiles(file)
    await expect(confirm).toBeDisabled()
    await owner.goto(root + '/#course/heap')
    await expect(owner.getByLabel('我的笔记')).toHaveValue('from old site')
    await owner.getByText('学习数据已同步').waitFor()
    console.log('PASS Pages subpath, cross-origin file export, import preview, merge and repeat detection')
  } finally {
    await server.close()
  }
}

export async function verifyBrowser(origin, key, dir) {
  const browser = await chromium.launch({
    channel:
      process.env.BROWSER_CHANNEL ||
      (existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe') ? 'chrome' : undefined),
    headless: true,
  })
  const errors = []
  console.log('Test screenshots:', dir)
  async function open(width) {
    const page = await browser.newPage({ viewport: { width, height: 880 } })
    page.setDefaultTimeout(8500)
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('dialog', (d) => d.accept())
    return page
  }
  async function login(page) {
    await page.goto(origin + '/#admin')
    await page.getByLabel('本地开发密钥').fill(key)
    await page.getByText('本地登录').click()
    await page.getByText('站长工作台').waitFor()
  }
  async function fits(page, label) {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    assert.ok(overflow <= 1, label + ' overflow ' + overflow)
  }
  async function checkTitleFocus(page) {
    const title = page.getByLabel('标题', { exact: true })
    await title.click()
    const clear = await title.evaluate((input) => {
      const style = getComputedStyle(input)
      const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
      const rect = input.getBoundingClientRect()
      const actions = document.querySelector('.editor-actions').getBoundingClientRect()
      const tools = document.querySelector('.writing-tools').getBoundingClientRect()
      return ring > 0 && rect.top - ring > actions.bottom && rect.bottom + ring < tools.top
    })
    assert.ok(clear, 'Title focus outline must be visible between both editor toolbars')
  }
  try {
    const p = await open(1366)
    await p.goto(origin)
    await p.locator('.masthead').waitFor()
    await expect(p.locator('.header a[href="' + mainSite + '"]')).toHaveCount(0)
    await p.screenshot({ path: dir + '/home.png' })
    await fits(p, 'home desktop')
    assert.equal(await p.getByText('站长管理').count(), 0)
    await p.goto(origin + '/#courses')
    await expect(p.locator('.course-tile')).toHaveCount(29)
    const labs = await p.locator('.course-tile a[href^="#lab/"]').evaluateAll(links => links.map(a => a.href))
    assert.equal(new Set(labs).size, 29)
    await p.goto(origin + '/#course/dfs')
    await p.getByLabel('我的笔记').fill('guest-only')
    await login(p)
    await p.goto(origin + '/#course/dfs')
    await expect(p.getByLabel('我的笔记')).toHaveValue('')
    await p.getByLabel('我的笔记').fill('owner-only')
    await p.getByText('学习数据已同步').waitFor()
    await expect
      .poll(() =>
        p.evaluate(
          () => JSON.parse(localStorage.getItem('algorithm-visualization-lab/v1/learning')).notes.dfs,
        ),
      )
      .toBe('guest-only')
    await p.goto(origin + '/#admin/new/articles')
    await checkTitleFocus(p)
    await p.getByLabel('标题', { exact: true }).fill('集成测试文章')
    const md =
      '## 证明\n\n$x^2$\n\n```python\nprint(1)\n```\n\n[bad](javascript:alert(1))\n\n<script>window.executed=true</script>\n\n|x|y|\n|-|-|\n|1|2|'
    await p.getByLabel('Markdown 正文').fill(md)
    await p.getByText('实时预览').click()
    await p.locator('.preview .katex').first().waitFor()
    await p.locator('.preview .hljs').waitFor()
    await p.locator('.preview table').waitFor()
    await expect(p.locator('.preview script, .preview a[href^="javascript:"]')).toHaveCount(0)
    await p.getByText(/草稿已保存/).waitFor()
    await p.screenshot({ path: dir + '/editor.png' })
    const edit = p.url()
    assert.match(edit, /#admin\/edit\//)
    const q = await open(390)
    await q.goto(origin + '/#articles')
    await q.locator('.entries').waitFor()
    await expect(q.getByText('集成测试文章')).toHaveCount(0)
    await p.getByRole('button', { name: '发布', exact: true }).click()
    await p.getByText(/发布成功/).waitFor()
    await p.getByText('查看', { exact: true }).click()
    await p.locator('.toc button').first().waitFor()
    await p.screenshot({ path: dir + '/article.png' })
    await q.goto(p.url())
    await q.locator('.markdown table').waitFor()
    await fits(q, 'article')
    await q.screenshot({ path: dir + '/reader-mobile.png' })
    await q.goto(origin)
    await q.locator('.masthead').waitFor()
    await q.screenshot({ path: dir + '/mobile.png' })
    await fits(q, 'mobile')
    await q.getByLabel('切换主题').click()
    await expect(q.locator('html')).toHaveAttribute('data-theme', 'dark')
    await q.getByLabel('导航菜单').click()
    await q.locator('nav.open a[href="#notes"]').click()
    await q.locator('.narrow').waitFor()
    for (const [route, selector] of [
      ['lab/bfs', '.board'],
      ['compare', 'canvas'],
      ['lab/quick', '.demo'],
      ['practice', '.quiz'],
      ['course/binary', '.lesson-intro'],
      ['me', '.filters'],
    ]) {
      await q.goto(origin + '/#' + route)
      await q.locator(selector).first().waitFor()
      await fits(q, route)
      if (route === 'lab/bfs') {
        await q.getByLabel('下一步', { exact: true }).click()
        await expect(q.locator('.timeline output')).toHaveText(/^1 \/ /)
        await q.screenshot({ path: dir + '/lab.png', fullPage: true })
      }
    }
    for (const href of labs) {
      const topic = href.split('/').pop()
      await q.goto(href)
      await expect(q.getByLabel('切换实验')).toHaveValue(topic)
      await q.getByLabel('下一步', { exact: true }).click()
      await expect(q.locator('.timeline output')).toHaveText(/^1 \/ /)
      await fits(q, topic)
      if (topic === 'stack') await expect(q.locator('.demo-values.stack')).toHaveCSS('display', 'flex')
      await q.getByLabel('上一步', { exact: true }).click()
      await expect(q.locator('.timeline output')).toHaveText(/^0 \/ /)
    }
    console.log('PASS all 29 mobile labs step and rewind')
    await login(q)
    await q.goto(origin + '/#course/dfs')
    await expect(q.getByLabel('我的笔记')).toHaveValue('owner-only')
    await q.getByText('学习数据已同步').waitFor()
    await q.context().setOffline(true)
    await q.getByLabel('我的笔记').fill('offline edit')
    await q.getByText(/本次更改未确认/).waitFor()
    await q.context().setOffline(false)
    await q.getByText('学习数据已同步').waitFor()
    await q.reload()
    await expect(q.getByLabel('我的笔记')).toHaveValue('offline edit')
    await legacyRoundTrip(await open(768), q, dir)
    await q.goto(edit)
    await expect(q.getByLabel('Markdown 正文')).toHaveValue(md)
    await fits(q, 'mobile editor')
    await checkTitleFocus(q)
    await q.getByLabel('Markdown 正文').fill('different device')
    await q.getByText('保存草稿', { exact: true }).click()
    await q.getByText(/草稿已保存/).waitFor()
    await p.goto(edit)
    await expect(p.getByLabel('Markdown 正文')).toHaveValue('different device')
    await q.getByLabel('Markdown 正文').fill('new remote version')
    await q.getByText('保存草稿', { exact: true }).click()
    await q.getByText(/草稿已保存/).waitFor()
    await p.getByLabel('Markdown 正文').fill('local conflict')
    await p.getByText('保存草稿', { exact: true }).click()
    await p.getByText(/数据已变化/).waitFor()
    await expect(p.getByLabel('Markdown 正文')).toHaveValue('local conflict')
    assert.deepEqual(errors, [])
    console.log(
      'PASS browser: 29 courses, lab, mobile, guest isolation, Markdown safety, publish, second context, version conflict',
    )
  } finally {
    await browser.close()
  }
}

import { test, expect } from '@playwright/test'
import { PDFDocument, PDFName, PDFString } from 'pdf-lib'
import { synthetic } from './fixtures/documents'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'

const file = (bytes:Uint8Array) => ({name:'sample.pdf',mimeType:'application/pdf',buffer:Buffer.from(bytes)})
test('local workspace',async({page,context},info)=>{
  const unexpected:string[] = []
  await context.route('**/*',route=>{
    const req = route.request()
    if (/^http:\/\/127\.0\.0\.1:4173\/(assets\/[\w.-]+)?$/.test(req.url()) &&
        req.method()==='GET' && !req.postData()) return route.continue()
    unexpected.push(req.url())
    return route.abort()
  })
  await page.goto('/')
  const input = page.locator('input[type=file]')
  const list = page.locator('select')
  const status = page.locator('output')
  const button = (name:string)=>page.getByRole('button',{name,exact:true})
  const ready = async()=>expect(page.locator('fieldset')).toBeEnabled()
  const press = async(name:string)=>{
    await button(name).press('Enter')
    await ready()
  }
  const path = info.outputPath('source.pdf')
  const bytes = await synthetic('A')
  await writeFile(path,bytes)
  const hash = (value:Uint8Array)=>createHash('sha256').update(value).digest('hex')
  await input.setInputFiles(path)
  await expect(status).toHaveText('Files added in order')
  await expect(page.locator('canvas')).toBeVisible()
  await context.setOffline(true)
  await input.setInputFiles([])
  await expect(list.locator('option')).toHaveCount(3)
  const active = await PDFDocument.load(bytes)
  active.catalog.set(PDFName.of('OpenAction'),active.context.obj({S:'URI',URI:PDFString.of('https://example.invalid/') }))
  const encrypted = await PDFDocument.load(bytes)
  encrypted.context.trailerInfo.Encrypt = encrypted.context.register(encrypted.context.obj({Filter:'Standard'}))
  for(const invalid of [new Uint8Array(),Buffer.from('text'),Buffer.from('%PDF-1.7 broken %%EOF'),
      await synthetic('empty'),await active.save(),await encrypted.save({useObjectStreams:false})]) {
    await input.setInputFiles([file(await synthetic('B')),file(invalid)])
    await expect(status).toContainText('No files added')
    await expect(list.locator('option')).toHaveCount(3)
    await expect(page.locator('nav a')).toHaveCount(0)
  }
  await list.selectOption({index:2})
  await ready()
  await press('Earlier')
  await press('Earlier')
  await expect(button('Earlier')).toBeDisabled()
  await press('Rotate')
  await list.selectOption({index:2})
  await ready()
  await press('Delete')
  await expect(list.locator('option')).toHaveText(['1 · source.pdf / 3','2 · source.pdf / 1'])
  await page.locator('#ranges').fill('1,9')
  await press('Split')
  await expect(page.locator('nav a')).toHaveCount(0)
  await page.locator('#ranges').fill('1,2')
  await press('Split')
  const links = page.locator('nav a')
  await expect(links).toHaveCount(2)
  expect(await links.first().getAttribute('download')).not.toBe(await links.last().getAttribute('download'))
  await press('Extract')
  await expect(links).toHaveCount(1)
  await input.setInputFiles(file(await synthetic('B')))
  await expect(list.locator('option')).toHaveCount(4)
  await press('Export all / Merge')
  const pending = page.waitForEvent('download')
  await links.first().click()
  const download = await pending
  expect(download.suggestedFilename()).toMatch(/^PDFLocal-[\da-f-]+-1\.pdf$/)
  const pdf = await PDFDocument.load(await readFile(await download.path()))
  expect(pdf.getPages().map(p=>[p.getWidth(),p.getRotation().angle])).toEqual([[360,90],[320,0],[320,0],[340,90]])
  await page.evaluate(()=>{URL.createObjectURL=()=>{throw Error('forced')}})
  await press('Export all / Merge')
  await expect(status).toContainText('Export failed')
  await expect(links).toHaveCount(0)
  expect(hash(await readFile(path))).toBe(hash(bytes))
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  expect(unexpected).toEqual([])
})

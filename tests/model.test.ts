import { expect, test } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { synthetic } from './fixtures/documents'
import { groups, edit, merge } from '../src/pages'
import { output } from '../src/export'
import type { Source } from '../src/import'

async function source(name:'A'|'B') {
  return {name,doc:await PDFDocument.load(await synthetic(name))} as Source
}
async function inspect(data:Uint8Array) {
  const task = getDocument({data})
  const pdf = await task.promise
  const marks = []
  try {
    for (let i=1;i<=pdf.numPages;i++) {
      const page = await pdf.getPage(i)
      const text = (await page.getTextContent()).items.map(item=>'str' in item ? item.str : '').join('')
      const n = Number(text[1])
      expect(page.view).toEqual([0,0,300+20*n,480-10*n])
      marks.push(text+'/'+page.rotate)
    }
    return marks
  } finally { await task.destroy() }
}
test('reopen merge, split, extraction and edited exports',async()=>{
  const a = await source('A')
  const pages = merge([a])
  const merged = await inspect(await output(merge([await source('B'),a])))
  expect(merged).toEqual(['B1/0','B2/90','A1/0','A2/90','A3/0'])
  expect(merged).not.toEqual(['A1/0','A2/90','A3/0','B1/0','B2/90'])
  const parts = groups(pages,'1-2,3','split')
  expect(parts).toHaveLength(2)
  expect(await inspect(await output(parts[0]))).toEqual(['A1/0','A2/90'])
  expect(await inspect(await output(parts[1]))).toEqual(['A3/0'])
  expect(await inspect(await output(groups(pages,'3,1','extract')[0]))).toEqual(['A3/0','A1/0'])
  let rotated = edit(pages,1,'Rotate')
  expect(await inspect(await output(rotated))).toEqual(['A1/0','A2/180','A3/0'])
  for(let i=0;i<3;i++) rotated = edit(rotated,1,'Rotate')
  expect(rotated[1].turn).toBe(0)
  const moved = edit(edit(pages,2,'Earlier'),1,'Earlier')
  expect(await inspect(await output(edit(moved,2,'Delete')))).toEqual(['A3/0','A1/0'])
  expect(await inspect(await output(pages))).toEqual(['A1/0','A2/90','A3/0'])
},20000)
test('invalid plans fail atomically',async()=>{
  const pages = merge([await source('A')])
  for(const input of ['', '0','2-1','1,4','1-','-2','1,,2','1.5','x']) {
    expect(()=>groups(pages,input,'split')).toThrow()
    expect(()=>groups(pages,input,'extract')).toThrow()
  }
  expect(()=>merge([])).toThrow()
  expect(()=>edit(pages,0,'Earlier')).toThrow()
  expect(()=>edit(pages,2,'Later')).toThrow()
  expect(()=>edit(pages.slice(0,1),0,'Delete')).toThrow()
  await expect(output([])).rejects.toThrow()
  expect(pages.map(p=>p.index)).toEqual([0,1,2])
})

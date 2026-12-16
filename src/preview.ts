import type { Sheet } from './pages'
export async function preview({source,index,turn}:Sheet) {
  const page = await source.view.getPage(index+1)
  const rotation = (page.rotate + turn) % 360
  const size = page.getViewport({scale:1})
  const viewport = page.getViewport({rotation,scale:1400 / Math.max(size.width,size.height)})
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(viewport.width)
  canvas.height = Math.ceil(viewport.height)
  await page.render({canvas,viewport}).promise
  page.cleanup()
  return canvas
}

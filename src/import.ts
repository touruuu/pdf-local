import { PDFDocument, PDFName } from 'pdf-lib'
import { getDocument, GlobalWorkerOptions, PDFWorker } from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
GlobalWorkerOptions.workerSrc = worker
const parser = new PDFWorker()

export type Source = Awaited<ReturnType<typeof open>>
export async function open(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const decode = new TextDecoder()
  if (!decode.decode(bytes.slice(0, 5)).startsWith('%PDF-') ||
      !decode.decode(bytes.slice(-1024)).includes('%%EOF')) throw Error()
  const doc = await PDFDocument.load(bytes, { throwOnInvalidObject: true, updateMetadata: false })
  const count = doc.getPageCount()
  if (!count || count > 100 || ['AcroForm','OpenAction','AA','Names','Outlines','OCProperties']
    .some(key => doc.catalog.has(PDFName.of(key)))) throw Error()
  const task = getDocument({ worker: parser, disableWorkerRendering: true, data: bytes.slice(), stopAtErrors: true, useWasm: false,
    maxImageSize: 16000000, useWorkerFetch: false })
  try {
    const view = await task.promise
    if (view.numPages !== count) throw Error()
    for (let i = 0; i < count; i++) {
      const page = doc.getPage(i)
      const check = await view.getPage(i + 1)
      const {width,height} = check.getViewport({scale:1})
      if (!(width > 0 && height > 0 && Math.max(width,height) <= 14400) ||
          check.rotate !== (page.getRotation().angle % 360 + 360) % 360 ||
          page.node.Annots()?.size() || page.node.has(PDFName.of('AA'))) throw Error()
    }
    return {doc, view, task, name:file.name, size:file.size}
  } catch (error) {
    await task.destroy()
    throw error
  }
}

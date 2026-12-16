import { PDFDocument, degrees, rgb } from 'pdf-lib'

export async function synthetic(name: 'A' | 'B' | 'empty') {
  const doc = await PDFDocument.create({ updateMetadata: false })
  const count = { A: 3, B: 2, empty: 0 }[name]
  for (let i = 1; i <= count; i++) {
    const page = doc.addPage([300 + i * 20, 480 - i * 10])
    page.drawText(name + i, { x: 30, y: 350, size: 36 })
    page.drawRectangle({ x: 12, y: 18, width: 45, height: 10, color: rgb(1, 0, 0) })
    if (i === 2) page.setRotation(degrees(90))
  }
  return doc.save({ addDefaultPage: false, useObjectStreams: false })
}

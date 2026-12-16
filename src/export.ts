import { PDFDocument, degrees, type PDFPage } from 'pdf-lib'
import type { Sheet } from './pages'

export async function output(pages:Sheet[]) {
  if (!pages.length) throw Error()
  const pdf = await PDFDocument.create()
  const copies:PDFPage[] = []
  // A single copier per source shares embedded resources across its pages.
  for (const source of new Set(pages.map(page=>page.source))) {
    const positions = pages.flatMap((page,i)=>page.source===source ? [i] : [])
    const batch = await pdf.copyPages(source.doc,positions.map(i=>pages[i].index))
    positions.forEach((position,i)=>{ copies[position] = batch[i] })
  }
  copies.forEach((page,i)=>{
    page.setRotation(degrees((page.getRotation().angle + pages[i].turn + 360) % 360))
    pdf.addPage(page)
  })
  return pdf.save()
}

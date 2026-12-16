import './styles.css'
import { open, type Source } from './import'
import { edit, merge, groups, type Sheet } from './pages'
import { preview } from './preview'
import { output } from './export'

const get = <T extends HTMLElement = HTMLElement>(s:string) => document.querySelector<T>(s)!
const list = get<HTMLSelectElement>('select')
const files = get<HTMLInputElement>('[type=file]')
const ranges = get<HTMLInputElement>('#ranges')
const form = get<HTMLFieldSetElement>('fieldset')
const status = get('#status'), links = get('nav'), paper = get('#paper')
const actions = Array.from(document.querySelectorAll<HTMLButtonElement>('#actions button'))
let sources: Source[] = [], pages: Sheet[] = [], at = 0

function clearLinks() {
  for (const a of links.querySelectorAll('a')) URL.revokeObjectURL(a.href)
  links.replaceChildren()
}
function controls() {
  actions.forEach((button,i) => button.disabled = !pages.length ||
    [at === 0, at === pages.length-1, false, pages.length === 1][i])
  for (const id of ['all','extract','split']) get<HTMLButtonElement>('#'+id).disabled = !pages.length
}
async function run(label:string, failure:string, job:()=>Promise<string>) {
  if (form.disabled) return
  form.disabled = true
  clearLinks()
  status.textContent = label
  try { status.textContent = await job() }
  catch { status.textContent = failure }
  finally { form.disabled = false; controls() }
}
async function show(next:Sheet[], position:number) {
  const page = next[position]
  paper.replaceChildren('Rendering…')
  try {
    const canvas = await preview(page)
    pages = next
    at = position
    list.replaceChildren(...pages.map(({source,index},i) =>
      new Option((i+1)+' · '+source.name+' / '+(index+1))))
    list.selectedIndex = at
    get('#count').textContent = pages.length+' pages'
    get('#title').textContent = 'Page '+(at+1)+' of '+pages.length
    paper.replaceChildren(canvas)
    return 'Preview ready'
  } catch (error) {
    paper.replaceChildren('Preview unavailable')
    list.selectedIndex = at
    throw error
  }
}
files.onchange = () => {
  const batch = Array.from(files.files ?? [])
  files.value = ''
  if (!batch.length) return
  run('Checking PDFs…','No files added. Choose simple, valid, unlocked PDFs within 20 MiB, 10 files and 100 pages total.',async () => {
    const added:Source[] = []
    try {
      if (sources.length+batch.length > 10 ||
        [...sources,...batch].reduce((n,f)=>n+f.size,0)>20*1024*1024) throw Error()
      for (const file of batch) {
        added.push(await open(file))
        if ([...sources,...added].reduce((n,s)=>n+s.view.numPages,0)>100) throw Error()
      }
      await show([...pages,...merge(added)],pages.length)
      sources.push(...added)
      return 'Files added in order'
    } catch (error) {
      await Promise.allSettled(added.map(s=>s.task.destroy()))
      throw error
    }
  })
}
function change(next:Sheet[], pos:number) {
  return run('Rendering…','Cannot preview this page. Try another PDF.',()=>show(next,pos))
}
list.onchange = () => change(pages,list.selectedIndex)
actions.forEach((button,i) => button.onclick = () =>
  change(edit(pages,at,button.textContent!),Math.min(at+([-1,1,0,0][i]),pages.length-(i===3?2:1))))
ranges.oninput = clearLinks
for (const mode of ['all','extract','split'] as const) {
  get('#'+mode).onclick = () => {
    let sets:Sheet[][]
    clearLinks()
    try { sets = groups(pages,ranges.value,mode) }
    catch { status.textContent = 'Enter valid page ranges in ascending pairs, up to 100 output pages.'; return }
    run('Preparing PDFs…','Export failed. Try fewer pages.',async () => {
      const blobs:Blob[] = []
      let size = 0
      for (const set of sets) {
        status.textContent = 'Preparing PDF '+(blobs.length+1)+' of '+sets.length
        const data = await output(set)
        size += data.length
        if (size > 64*1024*1024) throw Error()
        blobs.push(new Blob([new Uint8Array(data)],{type:'application/pdf'}))
      }
      try {
        blobs.forEach((blob,i)=>{
          const a = document.createElement('a')
          a.download = 'PDFLocal-'+crypto.randomUUID()+'-'+(i+1)+'.pdf'
          a.textContent = 'Download PDF '+(i+1)
          a.href = URL.createObjectURL(blob)
          links.append(a)
        })
      } catch (error) { clearLinks(); throw error }
      return 'Ready to download'
    })
  }
}
get('#reset').onclick = () => location.reload()
form.disabled = false
controls()

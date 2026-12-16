import type { Source } from './import'
export type Sheet = {source:Source, index:number, turn:number}
export function merge(sources:Source[]): Sheet[] {
  if (!sources.length) throw Error()
  return sources.flatMap(source => source.doc.getPages().map((_,index) =>
    ({source,index,turn:0})))
}
export function groups<T>(pages:T[], input:string, mode:'split'|'extract'|'all') {
  if (!pages.length || pages.length > 100) throw Error()
  if (mode === 'all') return [pages]
  let total = 0
  const parts = input.split(',').map(token => {
    const match = /^([1-9]\d*)(?:\s*-\s*([1-9]\d*))?$/.exec(token.trim())
    if (!match) throw Error()
    const start = Number(match[1]), end = Number(match[2] ?? start)
    total += end - start + 1
    if (end < start || end > pages.length || total > 100) throw Error()
    return pages.slice(start - 1,end)
  })
  return mode === 'split' ? parts : [parts.flat()]
}
export function edit(pages:Sheet[], at:number, action:string) {
  const list = pages.slice()
  const page = list[at]
  if (!page) throw Error()
  if (action === 'Rotate') list[at] = {...page,turn:(page.turn + 90) % 360}
  else if (action === 'Delete' && list.length > 1) list.splice(at,1)
  else {
    const to = action === 'Earlier' ? at-1 : action === 'Later' ? at+1 : -1
    if (!list[to]) throw Error()
    list[at] = list[to]
    list[to] = page
  }
  return list
}

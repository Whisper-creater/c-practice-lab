import {onPages,onServer, readDifficulty, type Difficulty, type Level, type Question, type Schedule} from './study'
export interface Example { input:string; output:string; tip:string }
export type Program={
  id:string; title:string; category:string; ref?:string; starter?:string; level:Level; pitfall:boolean; keywords:string[]; group:string
  en:string; task:string; input:string; output:string; code:string; idea:string; trap:string; cases:Example[]
}
declare const __LIBRARY__:{programs:Program[]}
export const {programs}=__LIBRARY__
export const categories=[...new Set(programs.map(p=>p.category))]
export const getTask=(id:string)=>programs.find(q=>q.id===id)||programs[0]
export const blankCode='#include <stdio.h>\n\nint main(void) {\n    \n    return 0;\n}\n'
export type Notes={draft?:string; star?:boolean; wrong?:number; passed?:boolean; schedule?:Schedule; lastAt?:number}
export type Progress={id:string; en:boolean; data:Record<string,Notes>}
export const notebookKey='c-lab:programs:v1'
export function loadProgress():Progress{
  try {
    const raw=JSON.parse(localStorage.getItem(notebookKey)||'null')
    if(raw?.data&&raw.id)return raw
  } catch {}
  return {id:programs[0].id,en:false,data:{}}
}
export type OpenCode={id:string;writing:boolean; carry?:string; ask?:boolean; filter?:string; difficulty?:Difficulty}
export function readCode():OpenCode|null{
  const params=new URLSearchParams(location.hash.slice(1))
  const selected=programs.find(x=>x.id===params.get('code'))
  if(!selected)return null
  const carry=onPages?null:params.get('draft')
  return {id:selected.id,writing:params.get('write')==='1',difficulty:readDifficulty(params),carry:carry?.slice(0,20000),ask:params.has('tutor')}
}

export function codePrompt(p:Program,code:string,feedback:string,reference:boolean):Question{
  const group=p.group
  return {id:'program-'+p.id,book:'专题练习',ref:p.ref,group,topic:p.title,kind:'coding',chapter:0,trap:p.pitfall,level:p.level,
    prompt:[p.title,p.task,p.input,p.output,'输入示例\n'+p.cases[0].input,'预期输出\n'+p.cases[0].output,
      reference?'当前在阅读参考实现。':'当前在独立编程，代码是本人的草稿。',feedback].join('\n'),
    code,answer:'以题目要求和用例为准',why:p.idea,hint:p.trap}
}

export type Execution={stdout:string;stderr:string;exitCode:number}
export type Output={results?:Execution[];logs?:string;error?:string;phase:string;index?:number}
export const matches=(a:string,b:string)=>a.trim().replace(/\s+/g,' ')===b.trim().replace(/\s+/g,' ')
export const okCase=(r:Execution,c:Example)=>r.exitCode===0&&matches(r.stdout,c.output)
export function describeError(msg:string) {
  if(/expected ';'/.test(msg))return '缺少分号。先检查标记位置和上一行末尾。'
  if(/undeclared (identifier|function)/.test(msg))return '有名称没有声明。检查拼写、作用域和头文件。'
  if(/expected expression/.test(msg))return '表达式不完整。看看赋值号或运算符后面有没有漏写值。'
  if(/expected '[}\])]'/.test(msg))return '括号没有配对。沿着报错行往前检查循环和条件语句。'
  if(/undefined symbol: (main|__main)/i.test(msg))return '这里需要完整的 C 程序，记得定义 int main(void)。'
  if(/memory access|out of bounds/i.test(msg))return '程序访问了无效的内存位置，检查数组边界与指针。'
  if(/divide by zero/i.test(msg))return '除数为零，检查取余和除法前的变量值。'
  return '先查看第一条错误。main.c 后面的两个数字分别表示行号和列号。'
}

declare global { interface Window { __localClang?:Blob } }
let asset:Promise<Blob>|undefined
function loadWorker(){
  if(window.__localClang)return Promise.resolve(window.__localClang)
  if(!asset) asset=new Promise<Blob>((resolve,reject)=>{
    const tag=document.createElement('script')
    tag.src=onServer?'/clang.js':'./03_代码/网页/运行环境/clang.js'
    const failed=()=>{asset=undefined;tag.remove();reject(Error('未找到本地编译器。请保留 03_代码 文件夹，或双击「启动刷题.cmd」再试。'))}
    tag.onload=()=>{if(window.__localClang){tag.remove();resolve(window.__localClang)}else failed()}
    tag.onerror=failed
    document.head.append(tag)
  })
  return asset
}
export class CRunner{
  worker?:Worker
  private pending?: (output:Output)=>void
  stop(){
    this.worker?.terminate()
    this.worker=undefined
    this.pending?.({phase:'stop'})
  }
  async run(code:string,inputs:string[],status:(s:string)=>void):Promise<Output>{
    if(code.length>32000)return {phase:'error',error:'代码超过 32000 个字符，请缩短后再运行。'}
    return new Promise(resolve=>{
      let timer=0
      const done=(out:Output)=>{
        if(this.pending!==done)return
        clearTimeout(timer)
        this.pending=undefined
        resolve(out)
      }
      this.pending=done
      const fail=(error:string)=>{
        done({phase:'error',error})
        this.worker?.terminate()
        this.worker=undefined
      }
      const timeout=(s:number,msg:string)=>{
        clearTimeout(timer)
        timer=window.setTimeout(()=>fail(msg),s*1000)
      }
      const download=onPages&&!this.worker
      status(this.worker?'正在编译…':'正在加载编译器…')
      timeout(download?180:22,download?'加载编译器超时，请检查网络后重试。':'编译器启动超时，请再试一次。')
      const source=onPages?Promise.resolve('./clang.worker.js'):loadWorker()
      source.then(blob=>{
        if(this.pending!==done)return
        if(!this.worker){
          if(typeof blob==='string')this.worker=new Worker(blob)
          else {
            const url=URL.createObjectURL(blob)
            try{this.worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
          }
        }
        this.worker.onerror=()=>fail(onPages?'无法加载编译器，请检查网络或换用新版浏览器。':'本地编译器启动失败，请刷新页面后重试。')
        this.worker.onmessage=({data}:{data:Output})=>{
          if(data.phase==='compile'){
            status('正在编译…')
            timeout(12,'编译超时，请检查宏定义和代码长度。')
          }else if(data.phase==='run'){
            const n=(data.index??0)+1
            status('正在运行 '+n+' / '+inputs.length)
            timeout(2.5,'第 '+n+' 组运行超时，已停止。检查循环条件、循环变量和输入结束条件。')
          }else if(data.phase==='error')fail(data.error||'编译器异常，请重试。')
          else done(data)
        }
        this.worker.postMessage({code,inputs})
      }).catch(e=>fail(e.message))
    })
  }
}

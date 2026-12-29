// Smoke and regression test the same bundled compiler worker that the page loads.
import {readdirSync,readFileSync} from 'node:fs'
import {Worker} from 'node:worker_threads'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {prepareCompiler} from './compiler.build.mjs'
await prepareCompiler()
globalThis.window={}
await import('./运行环境/clang.js')
const worker=new Worker("const {parentPort}=require('node:worker_threads');globalThis.self=globalThis;globalThis.postMessage=x=>parentPort.postMessage(x);parentPort.on('message',data=>self.onmessage({data}));"+await window.__localClang.text(),{eval:true,execArgv:[]})
const qdir=fileURLToPath(new URL('../../02_题库/编程练习/',import.meta.url))
const requested=new Set(process.argv.slice(2))
const programs=readdirSync(qdir).filter(x=>x.endsWith('.json')).flatMap(file=>JSON.parse(readFileSync(qdir+file,'utf8')))
  .filter(q=>!requested.size||requested.has(q.id))
if(requested.size)assert.equal(requested.size,programs.length,'未找到指定的编程题')
const normalized=s=>s.trim().replace(/\s+/g,' ')
const run=(code,inputs)=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Timed out')),18000)
  function done(reply){
    if(!reply.results&&!reply.error)return
    clearTimeout(timer)
    worker.off('message',done)
    resolve(reply)
  }
  worker.on('message',done)
  worker.postMessage({code,inputs})
})
let count=0
try{
  const broken=await run('int main(void){ int x= ; }',[''])
  assert.match(broken.error,/main.c:1:/)
  for(const q of programs){
    const res=await run(q.code,q.cases.map(c=>c.input))
    assert.equal(res.error,undefined,q.id+' '+res.error)
    assert.equal(res.results.length,q.cases.length)
    for(const [i,example] of q.cases.entries()){
      const result=res.results[i]
      assert.equal(result.exitCode,0,q.id+' #'+i+' '+result.stderr)
      assert.equal(normalized(result.stdout),normalized(example.output),q.id+' #'+i+' '+example.input)
      count++
    }
  }
  console.log('Clang WASI verified',programs.length,'programs /',count,'tests and syntax error detection.')
}finally{await worker.terminate()}

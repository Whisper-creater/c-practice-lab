// Run only inside a disposable Worker. The compiler reads the bundled WASI assets in memory.
// Use the pinned package's own packaged-asset loader (including its integrity checks).
import {createToolchainFactory} from './node_modules/@live-codes/clang-wasm/src/toolchain-core.js'
import {CLANG_DRIVER_DEFAULT_ARGS, compilerDiagnostics} from '@live-codes/clang-wasm/toolchain'
import {makeStdin} from './node_modules/@live-codes/clang-wasm/src/output.js'

const {createToolchain}=createToolchainFactory({packaged:{
  root:new URL('https://clab-assets.invalid/'),
  readFile:async name=>{
    const s=atob(binaries[name])
    const bytes=new Uint8Array(s.length)
    for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i)
    return bytes
  }
}})
const maxWasmMemoryBytes=64*1024*1024
let compiler
self.onmessage=async({data:{code,inputs}})=>{
  try{
    if(!compiler)compiler=await createToolchain()
    postMessage({phase:'compile'})
    const built=await compiler.lock(()=>compiler.captureCompilerOutput(()=>
      compiler.runtime.compileArtifact(code,{language:'C',fileName:'main.c',maxWasmMemoryBytes,
        compileArgs:[...CLANG_DRIVER_DEFAULT_ARGS,'-std=c17','-O0','-Wall']})))
    const logs=compilerDiagnostics(built.raw).join('\n').slice(0,4000)
    if(built.error){
      postMessage({error:logs||built.error.message,phase:'build-error'})
      return
    }
    const results=[]
    for(const [idx,text] of inputs.entries()){
      postMessage({phase:'run',index:idx})
      let stdout='',stderr=''
      const cap=str=>{
        if(str.length>16384)throw Error('输出超过 16 KiB，请检查循环是否结束。')
        return str
      }
      try{
        const run=await compiler.execute(built.result,{maxWasmMemoryBytes,args:[],
          stdin:makeStdin(text && !text.endsWith('\n')?text+'\n':text),
          stdout:chunk=>{stdout=cap(stdout+chunk)},stderr:chunk=>{stderr=cap(stderr+chunk)}})
        results.push({stdout,stderr,exitCode:run.exitCode})
      }catch(e){results.push({stdout,stderr:String(e.message||e),exitCode:-1})}
    }
    postMessage({phase:'done',results,logs})
  }catch(e){postMessage({phase:'error',error:String(e.message||e)})}
}

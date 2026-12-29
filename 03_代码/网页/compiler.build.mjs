import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
const root=fileURLToPath(new URL('.',import.meta.url))
export async function prepareCompiler(site){
  const target=resolve(root,'运行环境')
  const pkg=resolve(root,'node_modules/@live-codes/clang-wasm')
  const location=resolve(target,'clang.js')
  const version=createHash('sha256')
  for(const file of ['compiler.worker.mjs','package-lock.json','compiler.build.mjs'])version.update(readFileSync(resolve(root,file)))
  const key=version.digest('hex')
  if(!site&&existsSync(location)&&existsSync(resolve(target,'version'))&&readFileSync(resolve(target,'version'),'utf8')===key)return
  const src=await build({absWorkingDir:root,entryPoints:['compiler.worker.mjs'],bundle:true,
    minify:true,write:false,target:'es2022',format:'iife',legalComments:'inline'})
  const paths=['runtime-manifest.v1.json','bin/clang.wasm.gz','bin/memfs.wasm.gz','bin/sysroot.tar.gz','bin/lld.wasm.gz']
  const binaries=Object.fromEntries(paths.map(name=>[name,readFileSync(resolve(pkg,'assets',name)).toString('base64')]))
  const contents='const binaries='+JSON.stringify(binaries)+';\n'+src.outputFiles[0].text
  const licenses=['@live-codes/clang-wasm/LICENSE','@live-codes/clang-wasm/THIRD-PARTY-NOTICES.md',
    '@wasm-idle/llvm-core/LICENSE.txt','@wasm-idle/llvm-core/LICENSE.llvm.txt','@wasm-idle/llvm-core/LICENSE.emscripten.txt',
    '@bjorn3/browser_wasi_shim/LICENSE-MIT','fflate/LICENSE','@wasm-idle/core/LICENSE.txt']
    .map(path=>readFileSync(resolve(root,'node_modules',path),'utf8')).join('\n')
  if(site){
    // Pages 可直接加载 Worker，手机主线程无需再解析一份编译器和创建 Blob。
    mkdirSync(site,{recursive:true})
    writeFileSync(resolve(site,'clang.worker.js'),'/* '+licenses.replaceAll('*/','* /')+' */\n'+contents)
    return
  }
  mkdirSync(target,{recursive:true})
  writeFileSync(location,'/* '+licenses.replaceAll('*/','* /')+' */\nwindow.__localClang=new Blob(['+JSON.stringify(contents)+'],{type:"text/javascript"});\n')
  writeFileSync(resolve(target,'version'),key)
  console.log('本地编译环境已更新。仅首次运行 C 代码时加载。')
}

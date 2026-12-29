import { prepareCompiler } from './compiler.build.mjs'
import { build } from 'esbuild'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import assert from 'node:assert/strict'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../..')
const pages = process.argv.includes('--pages')
const site = pages ? resolve(here,'pages-dist') : undefined
const read = name => readFileSync(resolve(root, name), 'utf8')
const data = path => JSON.parse(read(path))
const config=data('复习配置.json')
const sections=config.知识点大类
const groups=sections.map(({id,title,detail,icon})=>({id,title,detail,icon}))
const bank = dir => readdirSync(resolve(root,'02_题库',dir)).filter(f=>f.endsWith('.json'))
  .flatMap(f=>data('02_题库/'+dir+'/'+f))
const programs=bank('编程练习')
assert.equal(new Set(programs.map(q=>q.id)).size,programs.length)
for(const id of config.易错编程)assert(programs.some(p=>p.id===id),id+' 易错程序缺失')
for(const p of programs){
  assert(p.code&&p.en&&p.idea&&p.task&&p.input&&p.output&&p.trap&&[1,2,3].includes(p.level),p.id)
  assert(groups.some(g=>g.id===p.group),p.id+' 编程题专题缺失')
  p.pitfall=config.易错编程.includes(p.id)
  if(p.focus) {
    const head=p.code.split('\n').filter(line=>line.endsWith('{')&&!line.startsWith(' ')&&line.match(new RegExp('\\b'+p.focus+'\\(')))
    assert.equal(head.length,1,p.id+' 要有一个可练习的目标函数')
    const start=p.code.indexOf(head[0])+head[0].length
    const end=p.code.indexOf('\n}',start)
    assert(end>start,p.id+' 函数结束位置')
    p.starter=p.code.slice(0,start)+'\n    /* 在这里补全函数 */\n    \n'+p.code.slice(end)
    delete p.focus
  }
  if(p.starter)assert(p.starter.includes('main(')&&p.starter.includes('/* 在这里补全函数 */')&&p.starter!==p.code,p.id+' 函数练习')
  assert(p.cases.length>=4 && p.cases.every(c=>c.tip&&c.input&&c.output),p.id)
}
await prepareCompiler(site)
const main=bank('同类练习')
const rank=new Map(groups.map((g,i)=>[g.id,i]))
const byGroup=(a,b)=>rank.get(a.group)-rank.get(b.group)
const featured=new Set(sections.map(g=>g.推荐))
programs.sort((a,b)=>byGroup(a,b)||Number(featured.has(b.id))-Number(featured.has(a.id))||Number(!!b.ref)-Number(!!a.ref)||a.level-b.level)
main.sort((a,b)=>byGroup(a,b)||a.level-b.level||Number(!!b.ref)-Number(!!a.ref))
const questions=[]
for (const {variant,...q} of main) {
  assert(groups.some(g=>g.id===q.group),q.id+'：专题缺失')
  assert(q.id && q.topic && [1,2,3].includes(q.level) && typeof q.trap==='boolean',q.id)
  assert(variant,q.id+'：缺少变式')
  questions.push(q)
  if (variant) questions.push({topic:q.topic,group:q.group,level:q.level,trap:q.trap,program:q.program,...variant,
    id:q.id+'-v',parent:q.id,book:'专题练习',chapter:0})
}
assert.equal(new Set(questions.map(q=>q.id)).size, questions.length)
for (const q of questions) {
  if(q.program)assert(programs.some(p=>p.id===q.program),q.id+' 关联的程序不存在')
  assert(q.hint && q.why && q.prompt && typeof q.answer==='string',q.id)
  if (q.kind!=='fill') {
    assert(['judge','multi','choice'].includes(q.kind),q.id)
    assert(q.options.length>=2&&q.options.length<=8,q.id)
    assert(q.answer&&[...q.answer].every(k=>'ABCDEFGH'.slice(0,q.options.length).includes(k)),q.id)
    assert(q.kind==='multi'||q.answer.length===1,q.id)
    assert.equal(new Set(q.options).size,q.options.length,q.id)
  }
}
for(const group of groups) {
  const list=main.filter(q=>q.group===group.id)
  assert(list.length>0, group.id)
  assert.equal(programs.find(p=>p.group===group.id)?.id,sections.find(s=>s.id===group.id).推荐, group.id+' 推荐代码')
}
if(process.env.CLAB_CHECK || process.argv.includes('--check')){
  // 直接使用离线页的判分函数，避免在测试里重写一套判分逻辑。
  const test=await build({absWorkingDir:here,entryPoints:['src/study.ts'],bundle:true,write:false,platform:'node',
    format:'esm',target:'es2022',define:{__PAGES__:String(pages),__CATALOG__:JSON.stringify({questions,groups}),'location.protocol':'"file:"','location.hostname':'""'}})
  const {grade,filterList,clearFilters,hasVariant,mistake,fitsDifficulty,readDifficulty,difficultyParams,anyDifficulty,plans,quickPractice}=await import('data:text/javascript;base64,'+Buffer.from(test.outputFiles[0].contents).toString('base64'))
  const practice={overview:anyDifficulty,records:{},generated:{},stars:[]}
  const fresh=quickPractice(practice,plans(practice,1000)).items
  assert.equal(fresh.length,10)
  assert.equal(new Set(fresh.map(q=>q.group)).size,10,'短练新题应覆盖不同专题')
  const [due,wrong,guessed,corrected]=main.map(q=>q.id)
  const miss={at:0,ok:false},hit={at:1,ok:true}
  practice.records={
    [due+'-v']:{attempts:[hit],schedule:{due_at:1}},
    [due]:{attempts:[miss],schedule:{due_at:2}},
    [wrong]:{attempts:[miss],schedule:{due_at:2}},
    [guessed]:{attempts:[{...hit,guessed:true}],schedule:{due_at:2}},
    [corrected]:{attempts:[miss,hit],schedule:{due_at:2}}
  }
  const plan=plans(practice,1000)
  const {items,counts}=quickPractice(practice,plan)
  assert.deepEqual(items.slice(0,3).map(q=>q.id),[due+'-v',wrong,guessed],'短练复习顺序')
  assert.deepEqual(counts,{到期:1,错题:1,不确定:1,新题:7})
  assert.equal(new Set(items.map(q=>q.parent||q.id)).size,10,'主练与变式不得重复入选')
  let reasons=0
  for(const q of questions){
    assert(grade(q,q.answer),q.id+' 标准答案')
    assert(!grade(q,'!invalid!'),q.id+' 错误答案')
    for(const a of q.accepts||[])assert(grade(q,a),q.id+' 别名 '+a)
    if(q.blanks)assert(grade(q,q.blanks.map(a=>a.at(-1)).join('␟')),q.id+' 多空题')
    if(!q.parent)assert(hasVariant(q),q.id+' 同类题')
    if(q.options)q.options.forEach((_,i)=>assert.equal(grade(q,'ABCDEFGH'[i]),q.answer==='ABCDEFGH'[i],q.id))
    if(q.book==='学习通'&&(q.kind==='choice'||q.kind==='judge'))q.options.forEach((_,i)=>{
      const key='ABCDEFGH'[i]
      if(q.answer!==key)assert(mistake(q,key),q.id+' 错因缺失 '+key)
    })
    for(const [input,reason] of Object.entries(q.mistakes||{})){
      assert(!grade(q,input)&&reason&&mistake(q,input)===reason,q.id+' 错因无效 '+input)
      reasons++
    }
  }
  console.log('题目错因',reasons)
  const course=filterList(main,{...clearFilters,origin:'course'})
  const textbook=filterList(main,{...clearFilters,origin:'book'})
  assert.equal(textbook.length,main.filter(q=>q.book==='学习通'?q.ref:q.source).length)
  console.log('课程题',course.length,'教材题',textbook.length,'两者重合',course.filter(q=>q.ref).length)
  for(const level of [0,1,2,3])for(const trap of [false,true]){
    const f={...clearFilters,level,trap}
    assert.deepEqual(readDifficulty(new URLSearchParams(difficultyParams(f)))??anyDifficulty,{level,trap})
    const selected=filterList(main,f)
    const codes=programs.filter(p=>fitsDifficulty(p.level,p.pitfall,f))
    assert.deepEqual(selected.map(q=>q.id),main.filter(q=>(!trap||q.trap)&&(level===0||q.level===level)).map(q=>q.id))
    assert.deepEqual(codes.map(p=>p.id),programs.filter(p=>(!trap||config.易错编程.includes(p.id))&&(level===0||p.level===level)).map(p=>p.id))
    assert(selected.length&&codes.length)
    const round=quickPractice({...practice,overview:f},plan)
    assert(round.items.length&&round.items.every(q=>fitsDifficulty(q.level,q.trap,f)),'短练难度与易错筛选')
    console.log(['全部','基础','进阶','难题'][level],trap?'易错':'不限',selected.length,'主练',codes.length,'编程')
  }
  console.log('离线判分通过',questions.length,'题')
  for(const g of groups)console.log(g.title,main.filter(q=>q.group===g.id).length,'+',programs.filter(p=>p.group===g.id).length,'编程题')
}
const output = await build({
  absWorkingDir: here, entryPoints:['src/main.tsx'], bundle:true, write:false,
  minify:true, legalComments:'inline', target:'es2022', jsx:'automatic',
  define: { 'process.env.NODE_ENV':'"production"', __PAGES__:String(pages), __CATALOG__:JSON.stringify({questions, groups}), __LIBRARY__:JSON.stringify({programs}) }
})
const font = (slug,family) => {
  const file = resolve(here,'node_modules/@fontsource-variable/'+slug+'/files/'+slug+'-latin-wght-normal.woff2')
  return '@font-face{font-family:"'+family+'";src:url(data:font/woff2;base64,'+
    readFileSync(file,'base64')+') format("woff2");font-style:normal;font-weight:100 900;font-display:swap}'
}
const css = font('inter','Inter')+font('jetbrains-mono','JetBrains Mono')+read('03_代码/网页/src/app.css')+read('03_代码/网页/src/lab.css')+read('03_代码/网页/src/diagram.css')
const script = output.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const cm=['@lezer/highlight',...['state','view','language','commands','lang-cpp','autocomplete'].map(x=>'@codemirror/'+x)]
const license = ['03_代码/DeepTutor/LICENSE',...cm.map(id=>'03_代码/网页/node_modules/'+id+'/LICENSE'), ...['inter','jetbrains-mono'].map(id=>
  '03_代码/网页/node_modules/@fontsource-variable/'+id+'/LICENSE')].map(read).join('\n')
const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>C 练习室 · 知识点总复习</title><meta name="referrer" content="no-referrer"><meta name="color-scheme" content="only light">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 36 36'%3E%3Crect width='36' height='36' rx='10' fill='%236657e9'/%3E%3Cpath d='M25 12a9 9 0 1 0 0 12' stroke='white' stroke-width='4' fill='none'/%3E%3C/svg%3E">
<style>` +css+ `</style></head><body><div id="root"></div><script>` +script+ `</script>
<script type="text/plain" id="licenses">Includes quiz utilities and an offline adaptation of the scheduler from HKUDS/DeepTutor, Apache-2.0.
` +license+ `
</script></body></html>`
const outputFile=site?resolve(site,'index.html'):resolve(root,'C语言刷题.html')
if(site){
  writeFileSync(resolve(site,'online-qr.png'),readFileSync(resolve(root,'docs/online-qr.png')))
  writeFileSync(resolve(site,'licenses.txt'),[read('NOTICE'),read('LICENSE'),license,read('03_代码/网页/node_modules/@live-codes/clang-wasm/THIRD-PARTY-NOTICES.md')].join('\n\n'))
}
writeFileSync(outputFile,html)
console.log(outputFile,groups.length,'个专题 ·',main.length,'道主练习 ·',questions.length-main.length,'道同类题 ·',programs.length,'道独立编程题 ·',questions.length+programs.length,'题 ·',Math.round(Buffer.byteLength(html)/1024),'KiB')

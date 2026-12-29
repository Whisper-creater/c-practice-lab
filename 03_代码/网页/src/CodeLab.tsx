import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowDownWideNarrow, Blocks, BookMarked, Braces, Calculator, CalendarCheck2, Check, Link2, Route, BookOpen,
  ChevronDown, ChevronRight, CircleAlert, CircleCheck, Clock3, Code2, Copy, Download, FileCode2, Files, FolderCode,
  GitBranch, Grid2X2, Hash, Info, KeyRound, Languages, Layers, Lightbulb, ListChecks, LoaderCircle, Menu, MousePointer2, Network,
  Play, RotateCcw, Search, Sparkles, SquarePen, Star, Square, Target, Terminal, TextCursorInput, TriangleAlert, X } from 'lucide-react'
import {BrandMark} from './art'
import {MemoryDemo,type Demo} from './MemoryDemo'
import {Code,IconButton,Inline} from './widgets'
import {Editor} from './Editor'
import {Tutor,type useChat} from './Tutor'
import { groups, topics, roots, questions, levelNames, onServer, last, localSchedule, dueText, topicItems, type Records, type Difficulty, anyDifficulty, fitsDifficulty,
  difficultyParams,quickPractice,modeNames,onPages,type Question,type RecordData, type Store } from './study'
import { DifficultyPicker,type Plan,type Group } from './Navigation'
import {type Program,type OpenCode,type Progress,type Notes,type Output,programs,codePrompt,blankCode,CRunner,
  describeError,okCase,getTask,loadProgress,notebookKey} from './programs'

const icons={Link2,Blocks,Calculator,Terminal,GitBranch,Grid2X2,ArrowDownWideNarrow,TextCursorInput,MousePointer2,Braces,Network,Files,Hash,Layers}
const searchKey=(s:string)=>s.toLowerCase().replace(/\s+/g,'')
const match=(p:Program,s:string)=>searchKey([p.title,p.category,...p.keywords,topics[p.group].title,p.task,p.en].join(' ')).includes(searchKey(s))
const due=(p:Notes)=>!!p?.schedule&&p.schedule.due_at<=Date.now()/1000
const hasWrong=(p:Notes)=>!!p?.wrong&&!p?.passed
type OpenLab=(writing:boolean,id?:string,filter?:string,difficulty?:Difficulty)=>void

export function ReviewHome({state,plan,choose,drill,openLab,resume,view,chat,quick,endRound}:{
  chat:ReturnType<typeof useChat>
  quick:(items:Question[])=>void;endRound:()=>void
  state:Store;plan:Plan;choose:(d:Difficulty)=>void;drill:(id:string,question?:string)=>void;openLab:OpenLab;resume:()=>void;view:(to:Group)=>void
}){
  const [query,search]=useState('')
  const [demo,showDiagram]=useState<Demo|null>(()=>location.hash==='#demo=pointer'?'pointer':location.hash==='#demo=list'?'list':null)
  const [progress]=useState(loadProgress)
  const input=useRef<HTMLInputElement>(null)
  const typed=query.trim()
  const difficulty=state.overview
  useEffect(()=>{
    history.replaceState(null,'',demo?'#demo='+demo:'#'+(difficultyParams(difficulty)||'topics'))
  },[demo,difficulty])
  const limited=!!difficulty.level||difficulty.trap
  const exercises=roots.filter(q=>fitsDifficulty(q.level,q.trap,difficulty))
  const library=programs.filter(p=>fitsDifficulty(p.level,p.pitfall,difficulty))
  const practice=(writing:boolean,id?:string)=>{
    const start=id||library.find(p=>p.id===progress.id)?.id||library[0]?.id
    if(start)openLab(writing,start,undefined,difficulty)
  }
  const filtered=typed?library.filter(p=>match(p,typed)):[]
  const first=filtered[0]
  const filteredTopics=groups.map(g=>({...g,list:exercises.filter(q=>q.group===g.id),codes:library.filter(p=>p.group===g.id)}))
    .filter(g=>(g.list.length||g.codes.length)&&(!typed||searchKey(g.title+g.detail).includes(searchKey(typed))||
      g.list.some(q=>q.topic.includes(typed))||filtered.some(p=>p.group===g.id)))
  const launch=(g:typeof filteredTopics[number])=>g.list.length?drill(g.id):practice(true,g.codes[0].id)
  const retry=programs.filter(p=>hasWrong(progress.data[p.id]))
  const scheduled=programs.filter(p=>due(progress.data[p.id]))
  const learned=programs.filter(p=>progress.data[p.id]?.passed).length
  const completed=roots.filter(q=>last(state.records[q.id])).length
  const round=state.round
  const continued=!round&&!limited&&!state.filters.trap&&!state.filters.level&&(!!state.records[state.active]||!!completed)
  const {items,counts}=quickPractice(state,plan)
  const mix=Object.entries(counts).filter(([,n])=>n).map(([label,n])=>label+' '+n+' 题')
  const covered=new Set(items.map(q=>q.group)).size
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();input.current?.focus()}
      if(e.key==='Escape'&&!demo)search('')
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[demo])
  return <div className="shell overview-shell">
    <header className="home-bar"><div className="home-width">
      <div className="brand"><BrandMark/><b>C 练习室</b></div>
      <nav>
        <button onClick={()=>view('review')}><CalendarCheck2 size={16}/><span>今日复习</span>{!!plan.due.length&&<b>{plan.due.length}</b>}</button>
        <button onClick={()=>view('wrong')}><BookMarked size={16}/>错题本{plan.wrong.length>0&&<b>{plan.wrong.length}</b>}</button>
        <button onClick={()=>view('star')}><Star size={16}/><span>我的收藏</span></button>
        {onServer&&<button className="home-key" onClick={chat.configure} title="设置 DeepSeek API Key">
          <KeyRound size={16}/>API Key{chat.available&&<i className="online-dot" aria-label="已配置"/>}</button>}
      </nav>
    </div></header>
    <main className="home-scroll"><div className="home-width home-body">
      <div className="home-top">
        <div><h1>知识点总复习</h1>
          <p>{completed} / {roots.length} 道主练习 <i/> {questions.length-roots.length} 道同类题 <i/> {learned} / {programs.length} 道编程题已通过</p>
        </div>
        <div className="home-actions">
          <button className="sub-btn" onClick={()=>practice(false)}><FolderCode size={17}/>代码资料夹</button>
          <button className="primary" onClick={()=>continued?resume():drill('all')}>{limited?'按筛选练习':continued?'继续练习':round?'另开练习':'开始练习'}<ArrowRight size={16}/></button>
        </div>
      </div>
      <section className="home-toolbar">
        <label className="lab-search"><Search size={17}/><input ref={input} type="search" value={query}
          placeholder="搜索知识点或代码，如冒泡排序" aria-label="搜索知识点或代码" onChange={e=>search(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){if(first)practice(false,first.id);else if(filteredTopics.length===1)launch(filteredTopics[0])}}}/>
          {!query&&<kbd>Ctrl K</kbd>}</label>
        <div className="home-modes">
          {scheduled.length>0&&<button onClick={()=>openLab(true,scheduled[0].id,'due')}><Clock3 size={15}/>到期代码 {scheduled.length}</button>}
          {!!retry.length&&<button onClick={()=>openLab(true,retry[0].id,'retry')}><RotateCcw size={15}/>重练代码 {retry.length}</button>}
          <button onClick={()=>drill('all')}><ListChecks size={16}/>{limited?'跨专题练习':'全部题目'}</button>
          <button className="mix-btn" disabled={!exercises.some(q=>q.group==='mixed')} onClick={()=>drill('mixed')}><Layers size={16}/>综合题 <ChevronRight size={14}/></button>
        </div>
      </section>
      {typed&&filtered.length>0&&<div className="search-results">
        {filtered.slice(0,8).map(p=><button key={p.id} onClick={()=>practice(false,p.id)}><FileCode2 size={14}/>{p.title}</button>)}
      </div>}
      <section className="home-difficulty" aria-label="按难度筛选">
        <div className="topic-filters">
          <DifficultyPicker value={difficulty} choose={choose} full count={d=>roots.filter(q=>fitsDifficulty(q.level,q.trap,d)).length+programs.filter(p=>fitsDifficulty(p.level,p.pitfall,d)).length}/>
        </div>
        <div className="match-count" aria-live="polite">
          {limited?<><span>已筛选 <b>{exercises.length}</b> 道主练 · <b>{library.length}</b> 道编程</span><button className="text-link" onClick={()=>choose(anyDifficulty)}><RotateCcw size={13}/>重置</button></>:<span>易错题可与难度叠加</span>}
        </div>
      </section>
      {!typed&&(round||items.length>0)&&<section className="quick-practice" aria-label="本轮练习">
        <span className="quick-icon"><Target size={22}/></span>
        <div className="quick-info">
          <h2>{round?modeNames[round.mode]:'推荐短练'}</h2>
          {round?<p>本轮已答 {round.done.length} / {round.ids.length} 题</p>:
            <p>{mix.join(' · ')}{mix.length===1&&covered>1&&' · 覆盖 '+covered+' 个专题'}</p>}
        </div>
        <div className="flex-gap"/>
        {round&&<><div className="quick-track" aria-hidden="true"><i style={{width:round.done.length/round.ids.length*100+'%'}}/></div>
        <button className="quick-reset" title="结束当前一轮，保留已提交的记录" onClick={endRound}>结束本轮</button></>}
        <button className="quick-start" onClick={()=>round?resume():quick(items)}>
          {round?round.done.length===round.ids.length?'查看本轮':'继续本轮':'练 '+items.length+' 题'}<ArrowRight size={15}/>
        </button>
      </section>}
      <div className={'group-cards'+(typed?' searching':'')}>
        {filteredTopics.map(g=>{
          const Icon=icons[g.icon as keyof typeof icons],{list,codes}=g
          const focus=g.id==='pointer'||g.id==='list'
          const answered=list.filter(q=>last(state.records[q.id])).length
          const solved=codes.filter(p=>progress.data[p.id]?.passed).length
          return <section className={'overview-card g-'+g.id} key={g.id}>
            <button className="home-topic" onClick={()=>launch(g)} aria-label={'练习'+g.title}>
              <span className="subject-mark"><Icon size={21}/></span>
              <div><h2>{g.title}{focus&&<span className="focus-tag">重点</span>}</h2><p>{g.detail}</p></div><ChevronRight size={16} className="subject-arrow"/>
            </button>
            <div className="home-links">
              {focus&&<button className="open-demo" aria-label={g.title+'图解'} onClick={()=>showDiagram(g.id as Demo)}><Route size={14}/>看图解</button>}
              {list.length>0&&<button onClick={()=>drill(g.id)} title={g.title+' · 已练 '+answered+' / '+list.length}>
                <ListChecks size={14}/>刷题 <em>{answered?answered+'/':''}{list.length}</em>
              </button>}
              {codes.length>0&&<>
                <button onClick={()=>practice(true,codes.find(p=>!progress.data[p.id]?.passed)?.id||codes[0].id)} title={g.title+' · 已通过 '+solved+' / '+codes.length}>
                  <SquarePen size={14}/>写代码 <em>{solved?solved+'/':''}{codes.length}</em>
                </button>
                <button onClick={()=>practice(false,codes[0].id)} title={'查看'+g.title+'代码'}><FolderCode size={14}/>查代码</button>
              </>}
            </div>
            {(answered>0||solved>0)&&<i style={{width:(answered+solved)/(list.length+codes.length)*100+'%'}}/>}
          </section>
        })}
      </div>
      {demo&&<MemoryDemo group={demo} close={()=>showDiagram(null)} drill={id=>{showDiagram(null);drill(demo,id)}}
        write={program=>{showDiagram(null);openLab(true,program)}}/>}
      {!filteredTopics.length&&<div className="home-empty">当前筛选下没有匹配的内容。<button className="text-link" onClick={()=>search('')}>清空搜索</button></div>}
    </div></main>
  </div>
}

function traceSort(p:Program){
  const a=p.cases[0].input.trim().split(/\s+/).slice(1).map(Number)
  const steps=[{arr:[...a],marks:[] as number[],note:'从样例数组开始，逐趟看顺序怎样变化。'}]
  const save=(marks:number[],note:string)=>steps.push({arr:[...a],marks,note})
  if(p.id==='arr-bubble-v2'){
    for(let i=a.length-1;i>0;i--){
      let count=0
      for(let j=0;j<i;j++)if(a[j]>a[j+1]){[a[j],a[j+1]]=[a[j+1],a[j]];count++}
      save(count?a.map((_,j)=>j).slice(i):a.map((_,j)=>j),count?'交换 '+count+' 次，'+a[i]+' 已到达最终位置。':'这一趟没有交换，可以提前结束。')
      if(!count)break
    }
  }
  if(p.id==='arr-select'){
    for(let i=0;i<a.length-1;i++){
      let k=i
      for(let j=i+1;j<a.length;j++)if(a[j]<a[k])k=j
      ;[a[i],a[k]]=[a[k],a[i]]
      save(a.map((_,j)=>j).slice(0,i+1),'在剩余部分选中 '+a[i]+'，'+(i===k?'已在正确位置。':'换到下标 '+i+'。'))
    }
  }
  if(p.id==='arr-insert-sort'){
    for(let i=1;i<a.length;i++){
      let j=i-1, key=a[i]
      while(j>=0&&a[j]>key){a[j+1]=a[j];j--}
      a[j+1]=key
      save(a.map((_,j)=>j).slice(0,i+1),'把 '+key+' 插到下标 '+(j+1)+'，前 '+(i+1)+' 个数已有序。')
    }
  }
  return steps
}
function SortSteps({p}:{p:Program}){
  const [i,set]=useState(0),steps=traceSort(p)
  if(steps.length<2)return null
  const step=steps[i],done=i===steps.length-1
  return <section className="trace lab-panel">
    <h3><ArrowDownWideNarrow size={16}/>排序演示 <span className="flex-gap"/><small>{i===0?'初始数组':'第 '+i+' 趟'}</small></h3>
    <div className="trace-values">{step.arr.map((v,n)=><span key={n} className={done||step.marks.includes(n)?'sorted':''}>{v}</span>)}</div>
    <p>{step.note}</p>
    <div className="trace-actions">
      <button onClick={()=>set(i-1)} disabled={!i}>上一趟</button>
      <div>{steps.map((_,j)=><button key={j} aria-label={j?'第 '+j+' 趟':'初始数组'} className={j===i?'active':''} onClick={()=>set(j)}/>)}</div>
      <button onClick={()=>set(done?0:i+1)}>{done?'重播':'下一趟'}{done?<RotateCcw size={13}/>:<ChevronRight size={14}/>}</button>
    </div>
  </section>
}

type TestReport={out:Output;mode:'test'|'sample'|'custom';input:string;source:string}
function Results({p,report}:{p:Program;report:TestReport}){
  const {out,mode,input}=report
  const [active,set]=useState(()=>{
    const index=out.results?.findIndex((r,i)=>mode==='custom'?r.exitCode!==0:!okCase(r,p.cases[i]))??0
    return Math.max(0,index)
  })
  if(out.error||!out.results)return <div className="run-report run-err" role="status">
    <b><CircleAlert size={16}/>{out.phase==='build-error'?'编译未通过':'运行已停止'}</b>
    <p>{out.phase==='build-error'&&describeError(out.error||'')}</p><pre>{out.error}</pre>
  </div>
  const rows=out.results, result=rows[active], sample=p.cases[active],custom=mode==='custom'
  const ok=(i:number)=>custom?rows[i].exitCode===0:okCase(rows[i],p.cases[i])
  const passed=rows.filter((_,i)=>ok(i)).length
  const allPassed=passed===rows.length
  return <div className="run-report" role="status">
    <div className="run-top"><b className={allPassed?'good-ink':'bad-ink'}>
      {allPassed?<CircleCheck size={16}/>:<CircleAlert size={16}/>}
      {custom?(allPassed?'运行完成':'运行出错'):mode==='test'?'自测通过 '+passed+' / '+rows.length:allPassed?'样例通过':'样例未通过'}</b>
      {rows.length>1&&<div className="case-buttons">{rows.map((_,i)=><button key={i} className={ok(i)?'ok':'bad'}
        aria-label={'查看用例 '+(i+1)+(ok(i)?' 已通过':' 未通过')} aria-pressed={active===i} onClick={()=>set(i)}>{i+1}</button>)}</div>}
    </div>
    {!ok(active)&&<p className="run-tip">{result.exitCode?result.stderr?describeError(result.stderr):'检查 main 的返回值，应正常返回 0。':sample.tip}</p>}
    {allPassed&&mode==='test'&&<p>全部输入输出匹配。还可以对照参考思路，检查是否使用了指定算法。</p>}
    <div className="io-box">
      <div><label>输入</label><pre>{(custom?input:sample.input).trimEnd()||'（空行）'}</pre></div>
      {!custom&&<div><label>预期输出</label><pre>{sample.output.trimEnd()}</pre></div>}
      <div><label>实际输出</label><pre className={ok(active)?'good-ink':'bad-ink'}>{result.stdout.trimEnd()||'（无输出）'}</pre></div>
    </div>
    {result.stderr&&<pre className="bad-ink">{result.stderr}</pre>}
    {out.logs&&<details><summary>查看编译提示</summary><pre>{out.logs}</pre></details>}
  </div>
}
function taskSummary(p:Program,r?:TestReport){
  if(!r)return ''
  if(r.out.error)return '本机提示：'+r.out.error.slice(0,1200)
  const rows=r.out.results||[]
  const i=rows.findIndex((x,i)=>r.mode==='custom'?x.exitCode!==0:!okCase(x,p.cases[i]))
  if(r.mode==='custom')return '自定义输入：'+r.input.slice(0,500)+'；实际输出：'+[rows[0]?.stdout,rows[0]?.stderr].join(' ').slice(0,600)
  if(i<0)return '本次运行 '+rows.length+' 组输入输出均匹配，未检查算法限定。'
  return '未通过的用例\n输入\n'+p.cases[i].input+'预期\n'+p.cases[i].output+'实际\n'+[rows[i].stdout,rows[i].stderr].join(' ').slice(0,500)
}
function CodeList({p,progress,filter,setFilter,go,close,difficulty,changeDifficulty,shown,query,search}:{
  p:Program;progress:Progress;filter:string;setFilter:(s:string)=>void;go:(p:Program)=>void;close:()=>void
  difficulty:Difficulty;changeDifficulty:(d:Difficulty)=>void;shown:Program[];query:string;search:(q:string)=>void
}){
  const [expand,setExpand]=useState<Record<string,boolean>>({[p.group]:true})
  const field=useRef<HTMLInputElement>(null),list=useRef<HTMLDivElement>(null)
  const data=progress.data
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();field.current?.focus();field.current?.select()}
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[])
  useEffect(()=>{
    setExpand(prev=>({...prev,[p.group]:true}))
    requestAnimationFrame(()=>list.current?.querySelector('.active-file')?.scrollIntoView({block:'nearest'}))
  },[p.id])
  const searching=!!query||!!difficulty.level||difficulty.trap||!!filter
  function clear(){setFilter('');changeDifficulty(anyDifficulty);search('')}
  return <aside className="files" aria-label="代码目录">
    <div className="files-top">
      <div className="file-heading"><FolderCode size={18}/><h2>代码资料夹</h2><span>{shown.length}</span><span className="flex-gap"/>
        <IconButton title="关闭目录" extra="close-files" onClick={close}><X size={17}/></IconButton>
      </div>
      <label className="lab-search"><Search size={16}/><input ref={field} type="search" placeholder="搜索算法或代码" aria-label="搜索算法或代码" value={query}
        onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&shown.length)go(shown[0])}}/>
        {!query&&<kbd>Ctrl K</kbd>}
      </label>
      <div className="files-filters">
        <select aria-label="筛选代码" value={filter} onChange={e=>setFilter(e.target.value)}>
          <option value="">全部代码</option><option value="example">例题改编</option><option value="star">已收藏</option><option value="retry">待重练</option><option value="due">到期复习</option>
        </select>
        <select aria-label="编程题难度" value={difficulty.level} onChange={e=>changeDifficulty({...difficulty,level:+e.target.value as Difficulty['level']})}>
          {['全部难度','基础题','进阶题','难题'].map((x,i)=><option key={i} value={i}>{x}</option>)}
        </select>
      </div>
      <div className="code-difficulty"><button className="trap-switch" aria-pressed={difficulty.trap} onClick={()=>changeDifficulty({...difficulty,trap:!difficulty.trap})}>
        <TriangleAlert size={13}/>易错题</button>
        {searching&&<button className="text-link" onClick={clear}>重置筛选</button>}
      </div>
    </div>
    <div className="file-tree" ref={list}>
      {groups.map(g=>{
        const items=shown.filter(q=>q.group===g.id)
        if(!items.length)return null
        const open=expand[g.id]??searching
        const Icon=icons[g.icon as keyof typeof icons]
        return <div className="file-group" key={g.id}>
          <button aria-expanded={!!open} className={'file-group-name'+(p.group===g.id?' picked':'')} onClick={()=>{
            setExpand({...expand,[g.id]:!open})
          }}><Icon size={16}/>{g.title}<span className="flex-gap"/><small>{items.length}</small>{open?<ChevronDown size={14}/>:<ChevronRight size={14}/>}</button>
          {open&&items.map(x=><button key={x.id} className={'file-row'+(p.id===x.id?' active-file':'')} onClick={()=>go(x)} aria-current={p.id===x.id?'page':undefined}>
            {data[x.id]?.passed?<CircleCheck size={14} className="good-ink"/>:hasWrong(data[x.id])?<CircleAlert size={14} className="bad-ink"/>:<FileCode2 size={14}/>}
            <span>{x.title}</span>{data[x.id]?.star?<Star size={12} fill="currentColor" className="is-star"/>:<small>{levelNames[x.level]}</small>}
          </button>)}
        </div>
      })}
      {!shown.length&&<div className="tree-empty">没有符合条件的代码<button className="text-link" onClick={clear}>显示全部</button></div>}
    </div>
    <div className="files-foot"><span>编程进度</span><span className="flex-gap"/><strong>{programs.filter(x=>data[x.id]?.passed).length}</strong> / {programs.length}</div>
  </aside>
}

function Statement({p,en,toggle,write,notes}:{p:Program;en:boolean;toggle:()=>void;write:boolean;notes:Notes}){
  return <aside className="lab-info" aria-label="编程要求">
    <section className="lab-panel brief"><h3><ListChecks size={16}/>编程要求<span className="flex-gap"/>
      <button onClick={toggle} className="lang-btn" title={en?'查看中文题目':'切换到英文题目'}><Languages size={14}/>{en?'中文':'English'}</button></h3>
      {p.ref&&<div className="ref-line"><BookOpen size={13}/><span>{p.ref}</span></div>}
      <p lang={en?'en':'zh-CN'}>{en?p.en:p.task}</p>
      {(!en||p.starter)&&<><p className="constraint"><b>输入</b> {p.input}</p><p className="constraint"><b>输出</b> {p.output}</p></>}
      {write&&p.starter&&<p className="constraint">已提供输入输出和主函数，补全标注处即可。也可以选「从头写」。</p>}
      <div className="io-box sample-box">
        <div><label>{en?'Sample input':'样例输入'}</label><pre>{p.cases[0].input.trimEnd()}</pre></div>
        <div><label>{en?'Sample output':'样例输出'}</label><pre>{p.cases[0].output.trimEnd()}</pre></div>
      </div>
    </section>
    {!write&&<SortSteps p={p}/>}
    {write?<details className="lab-panel hint-box"><summary><Lightbulb size={16}/>给我一点提示 <ChevronDown size={15}/></summary>
      <p><Inline text={p.idea}/></p></details>:<section className="lab-panel concept">
        <h3><Lightbulb size={16}/>解题思路</h3><p><Inline text={p.idea}/></p>
        <h3 className="trap-head"><TriangleAlert size={15}/>容易写错的地方</h3><p><Inline text={p.trap}/></p>
      </section>}
    {notes.schedule&&<div className="schedule-tip"><Clock3 size={14}/>下次复习　{dueText(notes.schedule.due_at)}{notes.wrong?' · 错过 '+notes.wrong+' 次':''}</div>}
    {write&&<p className="local-hint"><Info size={14}/>程序在浏览器内编译。自测按空白分隔比对输出，不检查具体算法。草稿自动保存在本机。</p>}
  </aside>
}

export function CodeLab({initial,exit,records,patch,chat,drills}:{
  initial:OpenCode;exit:()=>void;records:Records;patch:(id:string,data:Partial<RecordData>)=>void
  chat:ReturnType<typeof useChat>;drills:(id:string,difficulty:Difficulty)=>void
}){
  const [progress,save]=useState<Progress>(()=>({...loadProgress(),id:initial.id}))
  const [carry,carrySet]=useState(initial.carry)
  const [filter,setFilter]=useState(initial.filter||'')
  const [difficulty,changeDifficulty]=useState(initial.difficulty||anyDifficulty)
  const [query,search]=useState('')
  const shown=programs.filter(x=>fitsDifficulty(x.level,x.pitfall,difficulty)&&(!query||match(x,query))&&(
    filter==='star'?progress.data[x.id]?.star:filter==='retry'?hasWrong(progress.data[x.id]):filter==='due'?due(progress.data[x.id]):filter==='example'?!!x.ref&&!x.ref.includes('延伸'):true))
  const [write,writing]=useState(initial.writing)
  const [files,showFiles]=useState(false)
  const [tutor,showTutor]=useState(initial.ask||false)
  const [notice,tell]=useState('')
  const timer=useRef(0)
  const [status,display]=useState('')
  const [tab,switchTab]=useState<'sample'|'custom'>('sample')
  const [report,received]=useState<TestReport>()
  const [revision,reset]=useState(1)
  const runner=useRef(new CRunner())
  const p=getTask(progress.id), notes=progress.data[p.id]||{}
  const code=write?carry??notes.draft??p.starter??blankCode:p.code
  const [custom,editCustom]=useState(p.cases[0].input)
  const [backup,setBackup]=useState<string>()
  const visible=report&&report.source===code&&(!(report.mode==='custom')||report.input===custom)?report:undefined
  const content=useRef<HTMLDivElement>(null),resultPanel=useRef<HTMLDivElement>(null)
  const generation=useRef(0)
  const [saveError,setError]=useState(false)
  const [full,expandEditor]=useState(false)
  const [wantsReference,requestReference]=useState(false)
  const say=useCallback((text:string)=>{
    tell(text);clearTimeout(timer.current);timer.current=window.setTimeout(()=>tell(''),2200)
  },[])
  const setNotes=useCallback((edits:Partial<Notes>)=>save(old=>({...old,data:{...old.data,[p.id]:{...old.data[p.id],...edits}}})),[p.id])
  const first=useRef(true)
  useEffect(()=>{
    try{localStorage.setItem(notebookKey,JSON.stringify(progress));setError(false)}catch{setError(true)}
  },[progress])
  useEffect(()=>{
    const params=difficultyParams(difficulty)
    history.replaceState(null,'','#code='+p.id+(write?'&write=1':'')+(params?'&'+params:''))
  },[p.id,write,difficulty])
  useEffect(()=>{
    document.title=p.title+' · '+(write?'写代码':'代码资料夹')+' · C 练习室'
    if(!first.current)carrySet(undefined)
    first.current=false
    content.current?.scrollTo(0,0)
    const right=content.current?.querySelector('.lab-info')
    right?.scrollTo(0,0)
    requestReference(false)
  },[p.id,write])
  useEffect(()=>()=>{
    generation.current++;runner.current.stop();clearTimeout(timer.current)
  },[])
  useEffect(()=>{
    function listen(e:KeyboardEvent){
      if(e.key==='Escape'){
        if(files)showFiles(false)
        else if(tutor)showTutor(false)
        else if(full)expandEditor(false)
      }
      if(innerWidth<=960&&(e.ctrlKey||e.metaKey)&&e.key==='k')showFiles(true)
    }
    addEventListener('keydown',listen)
    return ()=>removeEventListener('keydown',listen)
  },[files,tutor,full])
  function stop(){generation.current++;runner.current.stop();display('')}
  function go(task:Program){
    showFiles(false)
    if(p.id===task.id)return
    if(status)stop()
    save(s=>({...s,id:task.id}))
    switchTab('sample');editCustom(task.cases[0].input);received(undefined);setBackup(undefined)
    showTutor(false);expandEditor(false);carrySet(undefined)
  }
  function mode(value:boolean){
    if(status)stop()
    writing(value);showTutor(false);expandEditor(false);received(undefined);switchTab('sample')
    content.current?.scrollTo(0,0)
  }
  function edit(source:string){
    if(carry!==undefined)carrySet(source)
    else setNotes({draft:source})
  }
  function replace(text:string){
    setBackup(code);edit(text);reset(x=>x+1);received(undefined)
  }
  function download(){
    const link=document.createElement('a')
    link.download=p.title+(write?'-练习':'')+'.c'
    link.href=URL.createObjectURL(new Blob([code],{type:'text/plain;charset=UTF-8'}))
    link.click()
    window.setTimeout(()=>URL.revokeObjectURL(link.href),800)
  }
  async function run(kind:'test'|'sample'|'custom'){
    if(status)return
    if(!code.trim())return say('先写一个完整的 C 程序。')
    if(code===p.starter)return say('先补全标注处的函数体，再运行。')
    const inputs=kind==='test'?p.cases.map(x=>x.input):[kind==='sample'?p.cases[0].input:custom]
    const id=++generation.current
    received(undefined)
    const out=await runner.current.run(code,inputs,display)
    if(id!==generation.current||out.phase==='stop')return
    display('')
    received({out,mode:kind,input:inputs[0],source:code})
    if(write&&kind==='test'&&(out.results||out.phase==='build-error'||out.error?.includes('运行超时'))){
      const passed=!!out.results?.every((r,i)=>okCase(r,p.cases[i]))
      const schedule=localSchedule(notes.schedule,passed,false,Date.now()/1000)
      setNotes({passed,lastAt:Date.now(),schedule,wrong:(notes.wrong||0)+(passed?0:1)})
    }
    requestAnimationFrame(()=>{
      const target=resultPanel.current
      if(target&&target.getBoundingClientRect().bottom>innerHeight)target.scrollIntoView({block:'nearest'})
    })
  }
  const context=codePrompt(p,code,taskSummary(p,visible),!write)
  const record=records[context.id]||{}
  const test=visible?.mode==='test'?{at:notes.lastAt||0,answer:'见所附代码',guessed:false,ok:!!visible.out.results?.every((r,i)=>okCase(r,p.cases[i]))}:undefined
  const nearby=shown.filter(x=>x.group===p.group)
  const at=nearby.findIndex(x=>x.id===p.id)
  const next=nearby[at+1]||nearby.find(x=>x.id!==p.id)
  const sameLevel=topicItems[p.group].some(q=>fitsDifficulty(q.level,q.trap,difficulty))
  const goOnline=onPages?undefined:'http://127.0.0.1:5191/#'+new URLSearchParams({code:p.id,tutor:'1',write:write?'1':'0',...(write?{draft:code.slice(0,20000)}:{})}).toString()
  const tutorLabel=onPages?'查看提示':'追问 DeepSeek'
  return <div className={'shell code-lab'+(write?' writing':' reading')+(full?' full-editor':'')}>
    <header className="lab-header">
      <button className="back-btn" aria-label="返回" onClick={exit}><ArrowLeft size={17}/><span>返回</span></button>
      <button className="show-files" onClick={()=>showFiles(true)}><Menu size={18}/>目录</button>
      <div className="lab-crumb"><span>{topics[p.group].title}</span><ChevronRight size={14}/><strong>{p.title}</strong></div>
      <div className="lab-tabs">
        <button onClick={()=>mode(false)} aria-pressed={!write}><FolderCode size={16}/>查代码</button>
        <button onClick={()=>mode(true)} aria-pressed={write}><SquarePen size={16}/>自己写</button>
      </div>
      <div className="header-tools">
        <button className="text-link drills-link" onClick={()=>drills(p.group,sameLevel?difficulty:anyDifficulty)}><ListChecks size={16}/>{sameLevel?'同类刷题':'本专题全部题'}</button>
        <button className="ask-code" onClick={()=>showTutor(true)} aria-label={tutorLabel}><Sparkles size={16}/><span>{tutorLabel}</span></button>
      </div>
    </header>
    <div className="lab-body">
      {files&&<button className="shade" aria-label="收起代码目录" onClick={()=>showFiles(false)}/>}
      <div className={'files-box'+(files?' opened':'')}>
        <CodeList p={p} progress={progress} filter={filter} setFilter={setFilter} go={go} close={()=>showFiles(false)}
          difficulty={difficulty} changeDifficulty={changeDifficulty} shown={shown} query={query} search={search}/>
      </div>
      <main className="lab-content" ref={content}>
        <div className="lab-title">
          <div><h1>{p.title}</h1><span className={'badge level-badge level-'+p.level}>{levelNames[p.level]}</span>
            {p.pitfall&&<span className="badge trap-tag"><TriangleAlert size={12}/>易错</span>}
            <span className="badge custom-tag">{p.ref?p.ref.includes('延伸')?'延伸练习':'例题改编':'专项练习'}</span>
            {notes.passed?<span className="status-label good-ink"><CircleCheck size={14}/>已通过</span>:hasWrong(notes)&&<span className="status-label bad-ink">待重练</span>}
          </div>
          <div>
            <IconButton title={notes.star?'取消收藏代码':'收藏代码'} pressed={!!notes.star} extra={notes.star?'is-star':''} onClick={()=>{setNotes({star:!notes.star});say(notes.star?'已取消收藏':'已收藏到代码资料夹')}}><Star size={18} fill={notes.star?'currentColor':'none'}/></IconButton>
            <button className="sub-btn save-c" aria-label="下载 C 源文件" title="下载 C 源文件" onClick={download}><Download size={15}/><span>下载 .c</span></button>
            {!write?<button className="primary write-this" onClick={()=>mode(true)}><SquarePen size={15}/>练这道题</button>:
             next&&<button className="sub-btn next-code" onClick={()=>go(next)}>下一题<ArrowRight size={15}/></button>}
          </div>
        </div>
        {saveError&&<div className="storage-warning">浏览器无法保存进度，请先下载代码。</div>}
        {carry!==undefined&&<div className="carried-note">正查看带入的离线草稿，本机原稿仍保留。
          <button className="text-link" onClick={()=>{carrySet(undefined);reset(x=>x+1)}}>返回本机草稿</button></div>}
        <div className="lab-columns">
          <div className="lab-work">
            {write?<section className="editor-box">
              <div className="editor-bar">
                <FileCode2 size={15}/><span>main.c</span><small>{p.starter?'填入函数体':'Clang · C17'}</small>
                <span className="flex-gap"/>
                {backup!==undefined&&<button title="恢复上一个草稿" onClick={()=>{edit(backup);setBackup(undefined);reset(n=>n+1)}}><RotateCcw size={13}/>撤销</button>}
                {p.starter&&<button title="恢复带输入输出的函数框架" onClick={()=>replace(p.starter!)}>补函数</button>}
                <button title="重新从空程序开始" onClick={()=>replace(blankCode)}>{p.starter?'从头写':'重写'}</button>
                <button title="切换专注编辑" onClick={()=>expandEditor(!full)}>{full?'显示题目':'专注'}</button>
              </div>
              <Editor key={p.id+revision} draft={code} change={edit} run={()=>run(tab)}/>
            </section>:<Code key={p.id} code={p.code} notify={say}/>}
            {onPages&&!runner.current.worker&&!status&&<p className="compiler-notice">首次运行需加载约 38 MB 编译器，建议使用 Wi-Fi。</p>}
            <div className="run-tools">
              <button className={tab==='sample'?'tab-active':''} onClick={()=>{switchTab('sample');received(undefined)}}>样例</button>
              <button className={tab==='custom'?'tab-active':''} onClick={()=>{switchTab('custom');received(undefined)}}>自定义输入</button>
              <span className="flex-gap"/>
              {status?<><small className="busy"><LoaderCircle size={15} className="spin"/>{status}</small><button className="sub-btn" onClick={stop}><Square size={13}/>停止</button></>:
              <><button className={write?'sub-btn':'primary'} onClick={()=>run(tab)} title="运行当前输入（Ctrl + Enter）"><Play size={14}/>{tab==='sample'?'运行样例':'运行'}</button>
              {write&&<button className="primary" onClick={()=>run('test')}><Check size={16}/>提交自测</button>}</>}
            </div>
            {tab==='custom'&&<textarea value={custom} onChange={e=>editCustom(e.target.value)} maxLength={8000} className="custom-input" aria-label="自定义输入内容" autoCapitalize="off" autoCorrect="off" spellCheck="false" placeholder="输入程序从 stdin 读取的数据" rows={3}/>}
            {visible&&<div ref={resultPanel}><Results key={generation.current} p={p} report={visible}/></div>}
            {write&&<div className="work-foot">
              <button className="text-link" onClick={()=>showTutor(true)}><Sparkles size={14}/>{onPages?'查看提示':'请助教看代码'}</button>
              <button onClick={()=>mode(false)}>看参考代码</button>
              {!wantsReference?<button onClick={()=>requestReference(true)}>载入参考代码</button>:<>
                <button className="text-link" onClick={()=>{replace(p.code);requestReference(false)}}>确认替换草稿</button>
                <button onClick={()=>requestReference(false)}>取消</button></>}
            </div>}
          </div>
          <Statement key={p.id+String(write)} p={p} write={write} notes={notes} en={progress.en} toggle={()=>save(old=>({...old,en:!old.en}))}/>
        </div>
      </main>
    </div>
    {tutor&&<div className="code-tutor">
      <button className="shade" aria-label="关闭代码助教" onClick={()=>showTutor(false)}/>
      <Tutor key={p.id} compact focus={1} q={context} answer={write?'当前程序见题目中的代码段':'正在阅读参考代码'}
        result={test} rec={record} patch={patch} chat={chat} variant={()=>{if(next)go(next)}} close={()=>showTutor(false)} codeLink={goOnline}/>
    </div>}
    {notice&&<div className="toast" role="status">{notice}</div>}
  </div>
}

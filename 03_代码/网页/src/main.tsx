import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeft, CalendarCheck2, ChevronRight, Menu, PanelLeft, Sparkles } from 'lucide-react'
import { CodeLab, ReviewHome } from './CodeLab'
import { MemoryDemo,type Demo } from './MemoryDemo'
import { type OpenCode, readCode, loadProgress, programs } from './programs'
import { BrandMark } from './art'
import { AnswerGrid, Exercise, IconButton, StudyTimer } from './widgets'
import { Collection, Dialog, Sidebar, TopicFilters, type Popup, type Group } from './Navigation'
import { MorePractice, Tutor, useChat } from './Tutor'
import { type Filters, type Mode, type Question, type RecordData, type Store, byId, topicTitle, topicItems,
  clearFilters,filterList,fitsDifficulty,hasVariant,readFollow,readDifficulty,selectAnswer,completeAnswer,blankSep,
  keys, last, submitted, loadStore, modeNames, onPages, onServer, plans, roots, storageKey, submitReview } from './study'

type Drawer='left'|'right'|null

const initialParams=new URLSearchParams(location.hash.slice(1))
const startTopic=initialParams.get('topic')||''
const startItems=Object.hasOwn(topicItems,startTopic)?topicItems[startTopic]:null

function App(){
  const [incoming,receive]=useState(readFollow)
  const [lab,setLab]=useState<OpenCode|null>(readCode)
  const [diagram,showDiagram]=useState<Demo|null>(null)
  const [home,setHome]=useState(!incoming&&!startItems&&location.hash!=='#practice')
  function openLab(writing:boolean,id?:string,filter?:string,difficulty?:Store['overview']){
    setDrawer(null)
    setLab({id:id||loadProgress().id,writing,filter,difficulty})
  }
  function openHome(){setHome(true);setDrawer(null);setCollection(null);history.replaceState(null,'','#topics')}
  function closeHome(){setHome(false);history.replaceState(null,'','#practice')}
  const [state,set]=useState<Store>(()=>{
    const stored=loadStore()
    if(incoming)return {...stored,round:undefined,active:incoming.id,filters:clearFilters,allTopics:false,right:true}
    if(startItems){
      const first=startItems.find(x=>!submitted(stored.records[x.id]))||startItems[0]
      return {...stored,round:undefined,active:first.id,filters:clearFilters,allTopics:false}
    }
    const preset=!lab&&readDifficulty(initialParams)
    return preset?{...stored,overview:preset}:stored
  })
  const [focus,askFocus]=useState(incoming?1:0)
  useEffect(()=>{if(incoming||startItems)history.replaceState(null,'','#practice')},[])
  const [collection,setCollection]=useState<Group|null>(null)
  const round=state.round
  const [popup,setPopup]=useState<Popup|null>(null)
  const [drawer,setDrawer]=useState<Drawer>(incoming&&innerWidth<846?'right':null)
  const [busy,setBusy]=useState(false)
  const [unsaved,setUnsaved]=useState(false)
  const [width,setWidth]=useState(innerWidth)
  const [time,setTime]=useState(Date.now)
  const [justSubmitted,setJustSubmitted]=useState('')
  const [message,setMessage]=useState('')
  const noticeTimer=useRef(0)
  const middle=useRef<HTMLElement>(null)
  const update=useCallback((data:Partial<Store>)=>set(s=>({...s,...data})),[])
  const patch=useCallback((id:string,changes:Partial<RecordData>)=>set(s=>({...s,records:{...s.records,
    [id]:{...s.records[id],...changes}}})),[])
  const chat=useChat(patch)
  const compactLeft=width<1090, compactRight=width<846
  const showLeft=compactLeft?drawer==='left':state.left
  const showRight=!collection&&(compactRight?drawer==='right':state.right)
  const q=byId[state.active]||state.generated[state.active],rec=state.records[q.id]||{}
  const guess=!!rec.draftGuess
  const base=byId[q.parent||q.id]
  const pool=state.allTopics?roots:topicItems[base.group]
  const items=round?round.ids.map(id=>byId[id]||state.generated[id]):filterList(pool,state.filters)
  const current=round?.cursor||base.id
  const extraPractice=q.id!==current
  const i=items.findIndex(item=>item.id===current)
  const completed=round&&new Set(round.done)
  const answers=items.map(item=>completed&&!completed.has(item.id)?undefined:submitted(state.records[item.id]))
  const replay=!!completed&&!extraPractice&&!completed.has(q.id)
  const result=incoming?incoming.attempt:extraPractice?submitted(rec):answers[i]
  const answer=incoming?incoming.answer:(result?.answer||rec.draft||'')
  const plan=plans(state,time)
  const mode:Mode=collection||round?.mode||'chapter'
  const firstMissing=answers.findIndex(a=>!a)
  const finish=firstMissing===-1&&!incoming&&(!!round||i===items.length-1||justSubmitted===current)
  const wrap=i===items.length-1&&firstMissing>=0&&firstMissing<i
  const compactNavTitle=mode==='chapter'?topicTitle(q):modeNames[mode]
  const maxLeft=Math.max(212,Math.min(298,width-560-(showRight&&!compactRight?308:0)))
  const leftW=showLeft&&!compactLeft?Math.min(maxLeft,state.leftW):0
  const maxRight=Math.max(300,Math.min(540,width-leftW-534))
  const rightW=showRight&&!compactRight?Math.min(state.rightW,maxRight):0
  useEffect(()=>{
    function resize(){ setWidth(innerWidth);setDrawer(null) }
    addEventListener('resize',resize)
    const t=setInterval(()=>setTime(Date.now()),15000)
    return ()=>{removeEventListener('resize',resize);clearInterval(t)}
  },[])
  useEffect(()=>{
    try {localStorage.setItem(storageKey,JSON.stringify(state));setUnsaved(false)}
    catch {setUnsaved(true)}
  },[state])
  useEffect(()=>{
    middle.current?.scrollTo(0,0)
    setJustSubmitted('')
  },[q.id,collection,round?.mode])
  useEffect(()=>{if(!lab)document.title='C 练习室 · '+(home?'总复习':compactNavTitle)},[lab,home,compactNavTitle])
  useEffect(()=>{
    if(result&&!showRight&&middle.current) {
      const el=middle.current.querySelector('.verdict')
      if(el&&el.getBoundingClientRect().bottom>innerHeight) el.scrollIntoView({block:'start',behavior:'smooth'})
    }
  },[result?.at])
  function notice(value:string){
    clearTimeout(noticeTimer.current)
    setMessage(value)
    noticeTimer.current=window.setTimeout(()=>setMessage(''),2100)
  }
  function setQuestion(id:string){
    receive(null);setDrawer(null);setCollection(null);askFocus(0)
    // 轮外加练保留进入时的题号，即使多道同类题共用同一主练也能准确返回。
    set(s=>({...s,active:id,round:s.round?.ids.includes(id)?{...s.round,cursor:id}:s.round}))
  }
  function navigate(to:Mode){
    if(to==='quick'){openHome();return}
    receive(null);setDrawer(null);askFocus(0)
    setCollection(to==='chapter'?null:to)
    if(to==='chapter')update({active:base.id,round:undefined})
    setTime(Date.now())
  }
  function topicClick(id:string,filters=state.filters,preferred?:string){
    if(home)closeHome()
    const allTopics=id==='all'
    const list=allTopics?roots:topicItems[id]
    let matches=filterList(list,filters)
    if(!matches.length){
      filters=clearFilters;matches=list
      notice('该专题暂无符合筛选的题，已显示全部')
    }
    const first=matches.find(x=>x.id===preferred)||matches.find(x=>!submitted(state.records[x.id]))||matches[0]
    if(preferred&&last(state.records[first.id]))patch(first.id,{retry:true,draft:'',draftGuess:false,hint:false})
    update({allTopics,filters,round:undefined});setQuestion(first.id)
    middle.current?.scrollTo(0,0)
  }
  function changeFilters(filters:Filters){
    const matches=filterList(pool,filters)
    if(!matches.length)return
    const next=matches.find(x=>x.id===base.id)||matches.find(x=>!submitted(state.records[x.id]))||matches[0]
    update({filters,overview:{level:filters.level,trap:filters.trap}})
    if(next.id!==q.id)setQuestion(next.id)
    middle.current?.scrollTo(0,0)
  }
  function openTutor(){
    if(compactRight)setDrawer('right')
    else update({right:true})
    askFocus(n=>n+1)
  }
  function startRound(next:Question[],index:number,nextMode=mode){
    if(home)closeHome()
    update({filters:clearFilters,allTopics:false,round:{mode:nextMode,ids:next.map(x=>x.id),done:[],cursor:next[index].id}})
    setQuestion(next[index].id)
    setPopup(null)
    middle.current?.scrollTo(0,0)
  }
  function go(index:number){
    if(index>=0 && index<items.length)setQuestion(items[index].id)
  }
  function advance(){
    if(finish){setPopup('complete');return}
    go(wrap?firstMissing:i+1)
  }
  function resetAnswer(id:string){
    patch(id,{retry:true,draft:'',draftGuess:false,hint:false})
    if(round?.done.includes(id))update({round:{...round,done:round.done.filter(x=>x!==id)}})
  }
  function goVariant(){
    if(!hasVariant(q)) return
    const id=q.id+'-v'
    if(submitted(state.records[id])&&(!round?.ids.includes(id)||completed?.has(id)))resetAnswer(id)
    setQuestion(id)
  }
  function addVariant(next:Question){
    set(s=>({...s,generated:{...s.generated,[next.id]:next}}))
    setQuestion(next.id)
  }
  function retry(){
    receive(null)
    resetAnswer(q.id)
    middle.current?.scrollTo(0,0)
  }
  function star(id:string){
    const was=state.stars.includes(id)
    update({stars:was?state.stars.filter(x=>x!==id):[id,...state.stars]})
    notice(was?'已取消收藏':'已加入我的收藏')
  }
  function choose(v:string){
    if(result||busy)return
    if(incoming)receive({...incoming,answer:v})
    else patch(q.id,{draft:v})
  }
  async function submit(){
    if(result||busy)return
    if(!completeAnswer(q,answer)){
      notice(q.options?'请先选择答案':q.blanks?'请把每一空都填完':'请先输入答案')
      const missing=q.blanks?.findIndex((_,i)=>!answer.split(blankSep)[i]?.trim())
      document.getElementById(missing===undefined?'fill':'blank'+missing)?.focus()
      return
    }
    setBusy(true)
    try {
      const {ok,schedule}=await submitReview(q,answer.trim(),guess,rec.schedule)
      const attempt={ok,answer:answer.trim(),guessed:guess,at:Date.now()}
      receive(null)
      patch(q.id,{attempts:[...rec.attempts||[],attempt],schedule,retry:false,draft:'',draftGuess:false,hint:false})
      setJustSubmitted(q.id)
      set(s=>round&&s.round?.ids===round.ids&&round.ids.includes(q.id)&&!s.round.done.includes(q.id)
        ?{...s,round:{...s.round,done:[...s.round.done,q.id]}}:s)
      setTime(Date.now())
    } finally { setBusy(false) }
  }
  function toggleLeft(){
    if(compactLeft)setDrawer(drawer==='left'?null:'left')
    else update({left:!state.left})
  }
  function toggleRight(){
    if(compactRight)setDrawer(drawer==='right'?null:'right')
    else update({right:!state.right})
  }
  function resizeSide(side:'left'|'right',e:PointerEvent<HTMLDivElement>){
    if(e.button!==0) return
    const start=e.clientX,elem=e.currentTarget
    elem.setPointerCapture(e.pointerId)
    document.body.classList.add('resizing')
    const change=(ev:globalThis.PointerEvent)=>{
      const d=ev.clientX-start
      if(side==='left') update({leftW:Math.max(204,Math.min(maxLeft,leftW+d))})
      else update({rightW:Math.max(288,Math.min(maxRight,rightW-d))})
    }
    elem.onpointermove=change
    elem.onlostpointercapture=()=>{
      document.body.classList.remove('resizing')
      elem.onpointermove=null
    }
  }
  useEffect(()=>{
    function keyboard(e:KeyboardEvent){
      if(home||lab||diagram)return
      if(e.key==='Escape'&&drawer){setDrawer(null);return}
      if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||popup||drawer||e.repeat) return
      const target=e.target as HTMLElement
      if(['TEXTAREA','INPUT','SELECT'].includes(target.tagName)||target.isContentEditable)return
      if(e.key==='?'){setPopup('keys');return}
      if(collection) return
      const k=e.key.toUpperCase()
      if(k==='S')star(q.id)
      else if(k==='T')toggleRight()
      else if(q.options&&keys.slice(0,q.options.length).includes(k)&&k.length===1)choose(selectAnswer(q,answer,k))
      else if(!extraPractice&&e.key==='ArrowLeft')go(i-1)
      else if(!extraPractice&&e.key==='ArrowRight')advance()
      else if(e.key==='Enter'&&!result&&(target.tagName!=='BUTTON'||target.closest('.option'))){submit()}
      else return
      e.preventDefault()
    }
    addEventListener('keydown',keyboard)
    return ()=>removeEventListener('keydown',keyboard)
  })
  const filters=!round&&!collection&&!q.parent&&<TopicFilters items={pool} filters={state.filters} setFilters={changeFilters}/>
  if(lab)return <>{chat.dialog}<CodeLab initial={lab} records={state.records} patch={patch} chat={chat}
    exit={()=>{setLab(null);history.replaceState(null,'',home?'#topics':'#practice')}}
    drills={(id,difficulty)=>{setLab(null);history.replaceState(null,'','#practice');topicClick(id,{...clearFilters,...difficulty})}}/></>
  if(home)return <>{chat.dialog}<ReviewHome state={state} plan={plan} chat={chat} choose={overview=>update({overview})}
    quick={list=>startRound(list,0,'quick')} endRound={()=>update({round:undefined})}
    drill={(id,preferred)=>topicClick(id,preferred?clearFilters:{...clearFilters,...state.overview},preferred)}
    openLab={openLab} resume={closeHome} view={to=>{closeHome();navigate(to)}}/></>
  const topicProgram=programs.find(p=>p.id===q.program)||programs.find(p=>p.group===q.group)
  function openDirectory(writing:boolean){
    const {level,trap}=state.filters
    const same=programs.filter(p=>p.group===q.group&&fitsDifficulty(p.level,p.pitfall,state.filters))
    const match=same.find(p=>p.id===q.program)||same[0]
    if(match)openLab(writing,match.id,undefined,{level,trap})
    else openLab(writing,topicProgram?.id)
  }
  return <div className="shell" style={{'--lw':leftW+'px','--rw':rightW+'px'} as CSSProperties}>
    {chat.dialog}
    <header className="topbar">
      <div className="brand-zone">
        {compactLeft&&<IconButton title="打开导航" onClick={toggleLeft}><Menu size={20}/></IconButton>}
        <button className="brand" title="返回总复习" onClick={openHome}><BrandMark/><b>C 练习室</b></button>
        {!compactLeft&&<IconButton title={showLeft?'收起导航':'展开导航'} onClick={toggleLeft}><PanelLeft size={18}/></IconButton>}
      </div>
      <div className="breadcrumbs">
        {round&&!collection ? <button className="return-list" onClick={()=>navigate(mode)}><ArrowLeft size={15}/>{mode==='chapter'?'返回专题':modeNames[mode]}</button>
         : <span>{modeNames[mode]}</span>}
        {!collection&&<><ChevronRight size={14}/><strong>{state.allTopics?'全部考点':topicTitle(q)}</strong></>}
      </div>
      {width>=1180&&filters}
      <span className="flex-gap"/>
      <button className="today" title="查看今日复习" onClick={()=>navigate('review')}><CalendarCheck2 size={16}/>
        今日已练 <b>{plan.today.length}</b> 题</button>
      <div className="top-divider"/>
      <StudyTimer/>
      {!showRight&&!collection&&<button className="open-tutor" onClick={toggleRight} title="展开助教"><Sparkles size={16}/><span>{onPages?(result?'解析':'提示'):width<380?'助教':'AI 助教'}</span></button>}
    </header>
    <div className="workspace">
      {drawer&&<button className="shade" aria-label="关闭侧栏" onClick={()=>setDrawer(null)}/>}
      {showLeft&&<Sidebar q={q} state={state} plan={plan} mode={mode} navigate={navigate} onTopic={topicClick}
        popup={setPopup} drawer={compactLeft} close={toggleLeft} overview={openHome} openLab={openDirectory}/>}
      {showLeft&&!compactLeft && <div className="resize-handle left-handle" onPointerDown={e=>resizeSide('left',e)}/>}
      <main ref={middle} className={'stage'+(collection?' listing':'')}>
        <div className="stage-inner">
          {width<1180&&filters}
          {incoming&&<div className="carried-note">已带入离线页当前题目{incoming.attempt?'和作答，未重复计分':''}<button className="text-link" onClick={()=>receive(null)}>返回本机记录</button></div>}
          {unsaved&&<div className="storage-warning">当前浏览器无法保存新进度，请检查可用空间和网站存储权限。</div>}
          {collection?<Collection key={collection} group={collection} plan={plan} records={state.records}
            back={()=>navigate('chapter')} start={(list,n)=>startRound(list,n)} unstar={star}/>:
          <>
            {round&&<div className="round-head"><button className="text-link" onClick={()=>navigate(mode)}><ArrowLeft size={14}/>返回{mode==='quick'?'总复习':modeNames[mode]}</button>
              <span>本轮已练 {round.done.length} / {items.length}</span></div>}
            <Exercise key={q.id} q={q} n={i+1} count={items.length} rec={rec} answer={answer} result={result} starred={state.stars.includes(q.id)}
              extra={onServer&&result&&<MorePractice base={base} previous={Object.values(state.generated).filter(x=>x.parent===base.id)}
                chat={chat} add={addVariant} open={setQuestion}/>}
              toggleStar={()=>star(q.id)} choose={choose} next={advance} prev={()=>go(i-1)} submit={submit} retry={retry}
              variant={goVariant} back={()=>setQuestion(current)} extraPractice={extraPractice} round={!!round} busy={busy} guessed={guess} toggleGuess={()=>patch(q.id,{draftGuess:!guess})}
              diagram={q.group==='list'||q.group==='pointer'?()=>showDiagram(q.group as Demo):undefined}
              program={topicProgram?writing=>openLab(writing,topicProgram.id):undefined} programTitle={topicProgram?.title} notify={notice} explain={openTutor} tutorVisible={showRight&&!compactRight} nextLabel={finish?'完成练习':wrap?'补答漏题':'下一题'} carried={!!incoming}/>
            {!extraPractice&&<AnswerGrid items={items} current={current} answers={answers} go={go}/>}
          </>}
        </div>
      </main>
      {showRight&&!compactRight&&<div className="resize-handle right-handle" onPointerDown={e=>resizeSide('right',e)}/>}
      {showRight&&<Tutor key={q.id+String(!!rec.retry||replay)} q={q} answer={answer} result={result} rec={rec} chat={chat} replay={replay}
        patch={patch} close={toggleRight} variant={goVariant} compact={compactRight} focus={focus}/>}
    </div>
    {message&&<div className="toast" role="status">{message}</div>}
    {diagram&&<MemoryDemo group={diagram} current={q.program} close={()=>showDiagram(null)} write={id=>{showDiagram(null);openLab(true,id)}}/>}
    {popup&&<Dialog type={popup} close={()=>setPopup(null)} records={state.records} items={items}
      finish={()=>{setPopup(null);update({round:undefined});navigate(mode)}} again={list=>{
        startRound(list,0)
      }}/>}
  </div>
}

createRoot(document.getElementById('root')!).render(<App/>)

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, LayoutGrid, FolderCode, SquarePen, BookMarked, BookOpen, CalendarCheck2, ChevronDown, ChevronRight, CircleCheck,
  GraduationCap, Inbox, Keyboard, Layers, RotateCcw, Settings2, Star, TriangleAlert, X } from 'lucide-react'
import { type Difficulty, type Filters, type Store, type Mode, type Records, type Question, groups, modeNames, pad, anyDifficulty, fitsDifficulty,
  last, wrongCount, sourceLabel, sectionLabel, dueText, plans, numberInTopic, levelNames, filterList, roots, topicItems, courseCount, onPages } from './study'
import { Progress } from './art'
import { IconButton, Inline } from './widgets'

export type Group=Exclude<Mode,'chapter'|'quick'>
export type Plan=ReturnType<typeof plans>
export type Popup='keys'|'settings'|'complete'

const nav=[
  {name:'chapter',icon:BookOpen}, {name:'review',icon:CalendarCheck2}, {name:'wrong',icon:BookMarked}, {name:'star',icon:Star}
] as const

export function DifficultyPicker({value,choose,count,full=false}:{
  value:Difficulty;choose:(next:Difficulty)=>void;count:(next:Difficulty)=>number;full?:boolean
}){
  const mistakes=count({...value,trap:true})
  return <>
    <div role="group" aria-label="题目难度" className="level-picker">
      {([0,1,2,3] as const).map(level=>{
        const total=count({...value,level})
        const label=full?['全部难度','基础题','进阶题','难题'][level]:levelNames[level]
        return <button key={level} title={label+' · '+total+' 题'} disabled={!total&&level!==0}
          aria-pressed={value.level===level} onClick={()=>choose({level,trap:value.trap})}>{label}</button>
      })}
    </div>
    <button className="trap-switch" aria-pressed={value.trap} disabled={!mistakes&&!value.trap}
      title={'只看易错题 · '+mistakes+' 题，可与难度叠加'} onClick={()=>choose({level:value.level,trap:!value.trap})}>
      <TriangleAlert size={14}/>{full?'易错题':'易错'}
    </button>
  </>
}

export function TopicFilters({items,filters,setFilters}:{items:Question[];filters:Filters;setFilters:(v:Filters)=>void}){
  const sources=[['all','全部来源'],['book','教材原题'],['course','学习通'],['example','教材改编'],['custom','专项练习']] as const
  const forms=[['','全部题型'],['choice','单选题'],['fill','填空题'],['multi','多选题'],['judge','判断题']]
  const setSource=(key:string):Filters=>({...filters,origin:key as Filters['origin']})
  return <div className="topic-filters">
    <DifficultyPicker value={filters} choose={next=>setFilters({...filters,...next})} count={next=>filterList(items,{...filters,...next}).length}/>
    <label className={'source-filter'+(filters.form?' chosen':'')}>
      <span>{forms.find(x=>x[0]===(filters.form||''))?.[1]}</span><ChevronDown size={13}/>
      <select aria-label="题目类型" value={filters.form||''} onChange={e=>setFilters({...filters,form:e.target.value})}>
        {forms.map(([v,label])=>{
          const count=filterList(items,{...filters,form:v}).length
          return <option key={v} value={v} disabled={!count}>{label} · {count} 题</option>
        })}
      </select>
    </label>
    <label className={'source-filter'+(filters.origin!=='all'?' chosen':'')}>
      <span>{sources.find(x=>x[0]===filters.origin)?.[1]}</span><ChevronDown size={13}/>
      <select aria-label="题目来源" value={filters.origin} onChange={e=>setFilters(setSource(e.target.value))}>
        {sources.filter(([v])=>v!=='course'||courseCount).map(([v,label])=>{
          const count=filterList(items,setSource(v)).length
          return <option key={v} value={v} disabled={!count}>{label} · {count} 题</option>
        })}
      </select>
    </label>
  </div>
}

export function Sidebar({q,state,plan,mode,navigate,onTopic,popup,close,drawer,openLab,overview}:{
  q:Question;state:Store;plan:Plan;mode:Mode;navigate:(mode:Mode)=>void;onTopic:(id:string)=>void
  popup:(p:Popup)=>void; close:()=>void;drawer:boolean;openLab:(writing:boolean)=>void;overview:()=>void
}){
  const scroll=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const list=scroll.current
    if(!list)return
    const active=list.querySelector('button.active') as HTMLButtonElement|null
    if(active)active.scrollIntoView({block:'nearest'})
    else list.scrollTop=0
  },[q.group,state.allTopics,mode])
  const counts={chapter:0,review:plan.due.length,wrong:plan.wrong.length,star:plan.star.length}
  return <aside className="sidebar" aria-label="练习导航">
    {drawer&&<div className="drawer-heading"><b>练习导航</b><IconButton title="关闭导航" onClick={close}><X size={18}/></IconButton></div>}
    <nav className="nav-list" aria-label="练习模式">
      {nav.map(({name,icon:Icon})=><button key={name} className={'nav-item'+(name===mode?' active':'')}
        onClick={()=>navigate(name)} aria-current={mode===name?'page':undefined}>
        <Icon size={18}/>{modeNames[name]}<span className="flex-gap"/>
        {name!=='chapter'&&<span className={'nav-counter'+(counts[name]?' has-items':'')}>{counts[name]}</span>}
      </button>)}
    </nav>
    <div className="lab-nav">
      <button onClick={()=>openLab(false)}><FolderCode size={17}/>代码资料夹</button>
      <button onClick={()=>openLab(true)}><SquarePen size={15}/>写代码</button>
    </div>
    <button className="work-nav" onClick={overview}><LayoutGrid size={17}/>总复习<span className="flex-gap"/><ChevronRight size={14}/></button>
    <div className="nav-divider"/>
    <div className="nav-title">
      <h3>知识点</h3>
      <button className={state.allTopics&&mode==='chapter'?'all-on':''} title="跨专题练习全部主练习" onClick={()=>onTopic('all')}>
        全部 {filterList(roots,state.filters).length} 题<ChevronRight size={12}/>
      </button>
    </div>
    <div className="chapters" ref={scroll}>
      {groups.map(({id,title},i)=>{
        const list=filterList(topicItems[id],state.filters)
        const done=list.filter(x=>last(state.records[x.id])).length
        const active=q.group===id && !state.allTopics && mode==='chapter'
        return <button key={id} disabled={!list.length} className={'chapter'+(active?' active':'')+(id==='mixed'?' mixed-topic':'')} onClick={()=>onTopic(id)}
          aria-current={active?'location':undefined} aria-label={title} title={title+' · 已答 '+done+' / '+list.length}>
          <span className="chapter-num">{id==='mixed'?<Layers size={15}/>:pad(i+1)}</span>
          <span className="chapter-name">{title}</span>{(id==='pointer'||id==='list')&&<span className="hot-dot" title="重点"/>}
          <span className="topic-count">{list.length}</span>
          {list.length>0&&done===list.length?<CircleCheck size={14} className="done-icon"/>:<Progress value={list.length?done/list.length:0} size={14}/>}
        </button>
      })}
    </div>
    <div className="sidebar-foot">
      <button onClick={()=>popup('keys')}><Keyboard size={17}/>快捷键<span className="flex-gap"/><kbd>?</kbd></button>
      <button onClick={()=>popup('settings')} aria-label="练习说明" title="练习说明"><Settings2 size={17}/></button>
    </div>
  </aside>
}

const collectionLabels={
  review:{title:'今日复习',icon:CalendarCheck2,empty:'暂时没有到期的题目',more:'答过的题会按结果安排下次复习。你也可以提前挑一道重练。',button:'开始复习'},
  wrong:{title:'错题本',icon:BookMarked,empty:'还没有错题',more:'每次答错的题会留在这里。重练答对后，也能回来查看。',button:'重练错题'},
  star:{title:'我的收藏',icon:Star,empty:'暂时没有收藏',more:'点击题目右上角的星标，就可以把想再看一遍的题放在这里。',button:'开始练习'}
}
export function Collection({group,plan,records,start,back,unstar}:{
  group:Group;plan:Plan;records:Records;start:(items:Question[],index:number)=>void;back:()=>void;unstar:(id:string)=>void
}){
  const [onlyUnsolved,setOnlyUnsolved]=useState(false)
  const meta=collectionLabels[group]
  const [topic,selectTopic]=useState('')
  const [difficulty,setDifficulty]=useState(anyDifficulty)
  const available=group==='review'?[...plan.due,...plan.upcoming]:plan[group]
  const matched=available.filter(q=>fitsDifficulty(q.level,q.trap,difficulty))
  const withinTopic=(q:Question)=>!topic||q.group===topic
  const within=(q:Question)=>withinTopic(q)&&fitsDifficulty(q.level,q.trap,difficulty)
  const wrong=group==='wrong'?plan.wrong.filter(within):[]
  const unsolved=wrong.filter(q=>!last(records[q.id])?.ok)
  const upcoming=group==='review'?plan.upcoming.filter(within):[]
  const list=group==='review'?plan.due.filter(within):group==='wrong'?(onlyUnsolved?unsolved:wrong):plan.star.filter(within)
  useEffect(()=>{
    if(topic&&!available.some(withinTopic))selectTopic('')
  },[topic,available.length])
  function rows(items:Question[]){
    return items.map((q,i)=>{
      const rec=records[q.id],a=last(rec),n=wrongCount(rec)
      return <div key={q.id} className="list-row">
        <button className="item-detail" onClick={()=>start(items,i)}>
          <div className="item-topic"><span>{q.topic}</span><span className="badge custom-tag">{sourceLabel(q)}</span></div>
          <span className="item-summary"><Inline text={q.prompt}/></span>
          <div className="item-meta">{sectionLabel(q)} · 第 {numberInTopic(q)} 题
            {n>0&&<span className="bad-ink">错过 {n} 次</span>}
            {a?.ok&&<span className="good-ink">{a.guessed?'不确定':'最近答对'}</span>}
            {group==='review'&&rec?.schedule&&<span className="review-ink">{dueText(rec.schedule.due_at)}</span>}
          </div>
        </button>
        {group==='star'&&<IconButton title="取消收藏" extra="is-star" onClick={()=>unstar(q.id)}><Star size={17} fill="currentColor"/></IconButton>}
        <IconButton title={'重练'+q.topic} onClick={()=>start(items,i)}><ChevronRight size={18}/></IconButton>
      </div>
    })
  }
  return <section className="card collection">
    <div className="collection-head">
      <h1><meta.icon size={23}/>{meta.title}</h1>
      {list.length>0&&<button className="primary" onClick={()=>start(list,0)}>{meta.button}<ArrowRight size={16}/></button>}
    </div>
    {group==='review'&&<div className="stats">
      <div><small>今日已练</small><b>{plan.today.length}</b></div>
      <div><small>现在待复习</small><b>{plan.due.length}</b></div>
      <div><small>已排期</small><b>{plan.upcoming.length}</b></div>
    </div>}
    {!!available.length&&<div className="topic-filters review-filters">
      <DifficultyPicker value={difficulty} choose={setDifficulty} count={d=>available.filter(q=>withinTopic(q)&&fitsDifficulty(q.level,q.trap,d)).length}/>
    </div>}
    {!!available.length&&<div className="list-filters">
      <select aria-label="按知识点筛选" value={topic} onChange={e=>selectTopic(e.target.value)}>
        <option value="">全部知识点 · {matched.length}</option>
        {groups.map(g=>{
          const n=matched.filter(q=>q.group===g.id).length
          return n>0?<option key={g.id} value={g.id}>{g.title} · {n}</option>:null
        })}
      </select>
      {group==='wrong'&&<>
      <button className={onlyUnsolved?'':'is-current'} onClick={()=>setOnlyUnsolved(false)}>全部错题 {wrong.length}</button>
      <button className={onlyUnsolved?'is-current':''} onClick={()=>setOnlyUnsolved(true)}>仍未答对 {unsolved.length}</button>
      </>}
    </div>}
    {list.length ? rows(list) : <div className="empty">
      <Inbox size={32}/><h3>{onlyUnsolved?'这些错题最近都答对了':available.length&&!available.some(within)?'没有符合筛选条件的题':meta.empty}</h3>
      <p>{onlyUnsolved?'点击全部错题，可以再次练习。':meta.more}</p>
      <button className="sub-btn" onClick={back}>继续专题练习<ArrowRight size={15}/></button>
    </div>}
    {upcoming.length>0&&<><h3 className="upcoming">接下来复习</h3>{rows(upcoming)}</>}
  </section>
}

const shortcuts=[['选择答案','A – H'],['提交答案','Enter'],['上一题 / 下一题','←  →'],['收藏或取消收藏','S'],
  ['展开或收起助教','T'],['查看快捷键','?'],['关闭弹窗或侧栏','Esc']]

export function Dialog({type,close,items,records,again,finish}:{
  type:Popup;close:()=>void;items:Question[];records:Records;again:(list:Question[])=>void;finish:()=>void
}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{ref.current?.showModal()},[])
  const missed=items.filter(q=>!last(records[q.id])?.ok)
  const unsure=items.filter(q=>{
    const a=last(records[q.id])
    return a?.ok&&a.guessed
  })
  const revisit=[...missed,...unsure]
  const focus=groups.map(g=>({title:g.title,count:revisit.filter(q=>q.group===g.id).length}))
    .filter(g=>g.count).sort((a,b)=>b.count-a.count)
  return <dialog className="dialog" ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="dialog-inner">
      <div className="dialog-head"><h2>{type==='keys'?'键盘快捷键':type==='settings'?'练习说明':'本轮练习完成'}</h2>
        <IconButton title="关闭" onClick={close}><X size={18}/></IconButton>
      </div>
      {type==='keys'&&<>{shortcuts.map(([name,key])=><div key={key} className="shortcut"><span>{name}</span><kbd>{key}</kbd></div>)}
        <p className="muted">输入文字时，字母键和方向键用于编辑。</p></>}
      {type==='settings'&&<>
        <h3>推荐短练</h3><p>每轮最多 10 题，优先复习到期、答错或答对但不确定的题，再补新题。返回首页或刷新可以继续当前一轮。切换到其他练习会替换本轮，已交卷的记录仍保留。</p>
        <h3>总复习</h3><p>先选基础、进阶或难题，再选知识点。「易错题」可以单独用，也能叠加在任一难度上。想重做自己答错过的题，请打开「错题本」。</p>
        <h3>学习记录</h3>{onPages?<p>进度、错题、收藏和代码草稿保存在当前浏览器，不跨设备同步。建议固定用同一个浏览器打开。清除网站数据会删除这些记录。</p>:<>
          <p>进度、收藏、生成题和对话保存在当前浏览器。离线 HTML 和本地网址各自保存记录。</p>
          <h3>DeepSeek 加练与追问</h3><p>「练同类题」使用内置题库。点击「DeepSeek 再出一题」会发送主练题和相关变式，追问会带上本题和近期对话。两者按用量计费。首页可填写或清除本页 Key。</p>
        </>}
        <p className="muted">C 练习室 · 1.1　使用 DeepTutor 的判题、复习和追问模块。</p>
      </>}
      {type==='complete'&&<div className="complete-content">
        <GraduationCap size={38}/><h3>答对了 {items.length-missed.length} / {items.length} 题</h3>
        {revisit.length?<><p>{[missed.length?'答错 '+missed.length+' 题':'',unsure.length?'答对但不确定 '+unsure.length+' 题':''].filter(Boolean).join('，')}。</p>
          <div className="recap" aria-label="建议重练的知识点">
            {focus.map(g=><span key={g.title}>{g.title} <b>{g.count}</b></span>)}
          </div></>:<p>这一轮全部答对了。可以在今日复习查看下次安排。</p>}
        <div className="dialog-buttons"><button className="sub-btn" onClick={finish}>结束本轮</button>
         <button className="primary" onClick={()=>again(revisit.length?revisit:items)}><RotateCcw size={15}/>{revisit.length?'重练这 '+revisit.length+' 题':'再练一轮'}</button></div>
      </div>}
    </div>
  </dialog>
}

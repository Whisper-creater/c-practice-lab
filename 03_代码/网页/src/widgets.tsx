import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import hljs from 'highlight.js/lib/core'
import c from 'highlight.js/lib/languages/c'
import { ArrowLeft, BookOpen, Check, CheckCircle2, ChevronLeft, ChevronRight, CircleAlert,
  CircleCheck, CircleX, Clipboard, CornerDownLeft, FileCode2, Lightbulb, ListChecks, Pause, Play,
  RotateCcw, Route, Shuffle, Sparkles, SquarePen, Star, Timer, TriangleAlert } from 'lucide-react'
import { type Attempt, type Question, type RecordData, provenance, dueText, keys, kindLabel,
  mistake, pad, sectionLabel, blankSep, showAnswer, selectAnswer, sourceLabel, levelNames, hasVariant, followLink, onPages, onServer } from './study'

hljs.registerLanguage('c',c)

export function Inline({text}:{text:string}){
  return <>{text.split('`').map((part,index)=>index%2 ? <code className="inline-code" key={index}>{part}</code>
   : <Fragment key={index}>{part}</Fragment>)}</>
}

export function IconButton({title,children,onClick,extra='',pressed}:{title:string; children:ReactNode;
    onClick:()=>void; extra?:string; pressed?:boolean}){
  return <button type="button" aria-label={title} title={title} aria-pressed={pressed}
    className={'icon-btn '+extra} onClick={onClick}>{children}</button>
}

export function StudyTimer(){
  const [running,setRunning]=useState(true)
  const [total,setTotal]=useState(0)
  useEffect(()=>{
    if(!running) return
    const key=setInterval(()=>{if(!document.hidden)setTotal(t=>t+1)},1000)
    return ()=>clearInterval(key)
  },[running])
  const label=running?'暂停计时':'继续计时'
  return <button className="timer" title={label} aria-label={label} onClick={()=>setRunning(!running)}>
    <Timer size={16}/><span>{total>=3600?pad(Math.floor(total/3600))+':':''}{pad(Math.floor(total/60)%60)}:{pad(total%60)}</span>
    {running?<Pause size={12} fill="currentColor"/>:<Play size={12} fill="currentColor"/>}
  </button>
}

export function Code({code,notify}:{code:string; notify:(v:string)=>void}) {
  const [copied,setCopied]=useState(false)
  const timeout=useRef(0)
  useEffect(()=>()=>clearTimeout(timeout.current),[])
  async function copy(){
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      clearTimeout(timeout.current)
      timeout.current=window.setTimeout(()=>setCopied(false),1700)
    } catch {notify('复制受限，请选中代码后按 Ctrl + C')}
  }
  const html=hljs.highlight(code,{language:'c'}).value
  return <div className="code-block">
    <div className="code-head">
      <span><FileCode2 size={14}/>C 语言</span>
      <button onClick={copy} className={'copy'+(copied?' copied':'')} title="复制代码">
        {copied?<Check size={14}/>:<Clipboard size={14}/>}{copied?'已复制':'复制'}
      </button>
    </div>
    <pre tabIndex={0} aria-label="题目代码"><span className="numbers" aria-hidden="true">{code.split('\n').map((_,i)=>i+1).join('\n')}</span>
    <code dangerouslySetInnerHTML={{__html:html}}/></pre>
  </div>
}

export function Explanation({q,result}:{q:Question;result:Attempt}){
  const whyWrong=!result.ok && mistake(q,result.answer)
  return <div className="explanation">
    {!result.ok && <><h4 className="bad-ink"><CircleX size={16}/>错在哪里</h4>
      <p>{whyWrong?<Inline text={whyWrong}/>:<>你填的是 <code className="inline-code">{showAnswer(q,result.answer)}</code>，本题答案为 <code className="inline-code">{showAnswer(q,q.answer)}</code>。</>}</p></>}
    <h4><Lightbulb size={16}/>{result.ok?'为什么答对了':'正确思路'}</h4>
    <p><Inline text={q.why}/></p>
    {(q.ref||q.page)&&<p className="example-source"><BookOpen size={14}/>{q.ref||q.source+' · 第 '+q.page+' 页'}</p>}
    {q.note&&<div className="errata"><CircleAlert size={15}/><span>{q.note}</span></div>}
    {q.original&&<details className="original"><summary>对照学习通原文与答案</summary>
      <p>{q.original.prompt}</p>{q.original.code&&<pre>{q.original.code}</pre>}
      {q.original.options?.map((text,i)=><pre key={i}>{keys[i]}　{text}</pre>)}
      <p>平台答案　{q.original.answer}</p></details>}
  </div>
}

export function Exercise(p:{
  extra?:ReactNode
  q: Question; n: number; count: number; answer:string; result?: Attempt; rec:RecordData; starred:boolean
  toggleStar:()=>void; choose:(answer:string)=>void; next:()=>void; prev:()=>void; submit:()=>void; retry:()=>void
  variant:()=>void; back:()=>void; busy:boolean; guessed:boolean; toggleGuess:()=>void
  notify:(v:string)=>void; explain:()=>void; diagram?:()=>void; program?:(writing:boolean)=>void; programTitle?:string; tutorVisible:boolean
  nextLabel:'完成练习'|'补答漏题'|'下一题'; extraPractice:boolean; round:boolean; carried:boolean
}){
  const {q,result,n,count,answer,starred}=p
  const backLabel=p.round?'返回本轮':'返回主练习'
  const isChoice=!!q.options, multi=q.kind==='multi'
  return <article className="question-card card">
    <div className="question-body">
      <div className="question-head">
        <div className="q-index">{p.extraPractice?'同类练习':<>第 <strong>{n}</strong> 题 <span className="q-total">/ {count}</span></>}</div>
        <span className="badge type-tag">{kindLabel(q)}</span>
        <span className={'badge level-badge level-'+q.level}>{levelNames[q.level]}</span>
        {q.trap&&<span className="badge trap-tag"><TriangleAlert size={12}/>易错</span>}
        <span className={'badge '+(q.source?'source-tag':'custom-tag')}>{sourceLabel(q)}</span>
        <span className="flex-gap"/>
        <IconButton extra={'favorite'+(starred?' is-star':'')} title={starred?'取消收藏':'收藏本题'} pressed={starred} onClick={p.toggleStar}>
          <Star size={19} fill={starred?'currentColor':'none'}/>
        </IconButton>
      </div>
      <div className="source-row">
        {p.extraPractice ? <button className="text-link" onClick={p.back}><ArrowLeft size={14}/>{backLabel}</button>
          : <><BookOpen size={14}/>{provenance(q)}</>}
        <span className="source-sep"/>
        <span>{q.topic}</span>{p.program&&<span className="related-code">
          {p.diagram&&<button onClick={p.diagram} className="see-code" title="查看指向关系"><Route size={14}/>看图解</button>}
          {q.program&&<button onClick={()=>p.program?.(true)} className="see-code" title={'练习 · '+p.programTitle}><SquarePen size={14}/>写代码</button>}
          <button onClick={()=>p.program?.(false)} className="see-code" title={'查看 · '+p.programTitle}><FileCode2 size={14}/>查代码</button>
        </span>}
      </div>
      {q.generated&&<p className="generated-disclaimer">本题及解析由 DeepSeek 生成，答案可能有误，请结合教材核对。</p>}
      <h1><Inline text={q.prompt}/></h1>
      {q.code && <Code code={q.code} notify={p.notify}/>}
      {multi&&<p className="multi-note">可选一项或多项，全部选对才得分。</p>}
      {isChoice ? <div className="options" role="group" aria-label={multi?'选择所有正确答案':'选择一个答案'}>
        {q.options!.map((item,i)=>{
          const key=keys[i], selected=answer.includes(key), right=result && q.answer.includes(key), wrong=result && selected&&!right
          const variant=right?' right':wrong?' wrong':selected?' chosen':''
          return <button key={key} disabled={!!result||p.busy} type="button"
            aria-pressed={selected} className={'option'+variant} onClick={()=>p.choose(selectAnswer(q,answer,key))}>
            <span className="letter">{key}</span>
            <span className={'option-text'+(/[\u4e00-\u9fa5]/.test(item)?' prose':'')}><Inline text={item}/></span>
            {right?<CircleCheck size={19}/>:wrong?<CircleX size={19}/>:selected?<span className="select-dot"/>:null}
          </button>
        })}
      </div> : q.blanks?<div className="multi-fill">
        {q.blanks.map((opts,index)=>{
          const fields=answer.split(blankSep),v=fields[index]||'',correct=result&&opts.includes(v.trim())
          return <div className="fill-section" key={index}>
            <label htmlFor={'blank'+index}>第 {index+1} 空</label>
            <div className={'answer-line'+(result?(correct?' right':' wrong'):'')}>
              <input id={'blank'+index} autoComplete="off" autoCapitalize="off" autoCorrect="off" aria-label={'第 '+(index+1)+' 空'} spellCheck="false" disabled={!!result||p.busy}
                value={v} maxLength={40} placeholder="输入答案"
                onChange={e=>p.choose(q.blanks!.map((_,i)=>i===index?e.target.value.replaceAll(blankSep,''):fields[i]||'').join(blankSep))}
                onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault()
                  if(index<q.blanks!.length-1)document.getElementById('blank'+(index+1))?.focus()
                  else p.submit()
                }}}/>
              {result?(correct?<CircleCheck size={17}/>:<CircleX size={17}/>):<CornerDownLeft size={15}/>}
            </div>
          </div>
        })}
      </div>:<div className="fill-section">
        <label htmlFor="fill">你的答案</label>
        <div className={'answer-line'+(result?(result.ok?' right':' wrong'):'')}>
          <input id="fill" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck="false" disabled={!!result||p.busy} value={answer}
            placeholder="在这里输入答案" maxLength={200} onChange={e=>p.choose(e.target.value)}
            onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();p.submit()}}}/>
          {result?(result.ok?<CircleCheck size={19}/>:<CircleX size={19}/>):<CornerDownLeft size={16}/>}
        </div>
      </div>}
      {result&&<div className={'verdict '+(result.ok?'yes':'no')} role="status">
        {result.ok?<CheckCircle2 size={19}/>:<CircleX size={19}/>}
        <div><strong>{result.ok ? (result.guessed?'答对了，已标记为不确定':'回答正确') : '回答错误'}</strong>
        {!result.ok&&<>　正确答案 <code>{showAnswer(q,q.answer)}</code></>}
        {!p.carried&&<small>{result.ok?'':'已加入错题本 · '}{p.rec.schedule&&'下次复习 '+dueText(p.rec.schedule.due_at)}</small>}</div>
        {onPages?null:onServer?<button className="text-link ask-again" onClick={p.explain}><Sparkles size={14}/>追问 DeepSeek</button>
          :<a className="text-link ask-again" rel="noreferrer" target="_blank" href={followLink(q,answer,result)}><Sparkles size={14}/>追问 DeepSeek</a>}
      </div>}
      {result&&!p.tutorVisible&&<div className="inline-explain"><Explanation q={q} result={result}/></div>}
      {p.extra}
    </div>
    <div className="question-actions">
      {p.extraPractice?<button className="sub-btn" onClick={p.back}><ArrowLeft size={16}/>{backLabel}</button>
       : <div className="nav-group">
        <button className="sub-btn" onClick={p.prev} disabled={n<=1} aria-label="上一题" title="上一题（←）"><ChevronLeft size={16}/><span>上一题</span></button>
        <button className="sub-btn" onClick={p.next} disabled={n===count&&p.nextLabel==='下一题'} aria-label={p.nextLabel} title={p.nextLabel+'（→）'}><span>{p.nextLabel}</span><ChevronRight size={16}/></button>
      </div>}
      <div className="flex-gap"/>
      {!result?<>
        <button className={'guess'+(p.guessed?' on':'')} aria-pressed={p.guessed} onClick={p.toggleGuess} title="蒙的，答对也提前复习">
          <span className="box">{p.guessed&&<Check size={11}/>}</span>不确定
        </button>
        <button className="primary" disabled={p.busy} onClick={p.submit}>提交答案<kbd><CornerDownLeft size={13}/></kbd></button>
      </>:<>
        <button className={'retry-btn '+(q.parent?'primary':'sub-btn')} onClick={p.retry} title="再做一次"><RotateCcw size={15}/><span>再做一次</span></button>
        {hasVariant(q) && <button className="primary" onClick={p.variant}><Shuffle size={16}/>练同类题</button>}
      </>}
    </div>
  </article>
}

export function AnswerGrid({items,current,answers,go}:{
  items:Question[]; current:string; answers:(Attempt|undefined)[]; go:(i:number)=>void
}){
  const perPage=10
  const currentIndex=items.findIndex(q=>q.id===current)
  const [page,changePage]=useState(Math.floor(currentIndex/perPage))
  useEffect(()=>changePage(Math.floor(currentIndex/perPage)),[current,currentIndex,items.length])
  const count=Math.ceil(items.length/perPage)
  const start=Math.max(0,Math.min(page,count-1))*perPage
  const shown=items.slice(start,start+perPage)
  const done=answers.filter(Boolean).length
  return <section className="card grid-card" aria-label="答题卡">
    <div className="grid-head">
      <h2><ListChecks size={17}/>答题卡</h2>
      <span className="grid-count">已答 {done} / {items.length}</span>
      <span className="flex-gap"/>
      {count>1&&<div className="grid-pager">
        <button className="icon-btn" aria-label="上一页题号" onClick={()=>changePage(page-1)} disabled={page<=0}><ChevronLeft size={15}/></button>
        <span>{Math.floor(start/perPage)+1} / {count}</span>
        <button className="icon-btn" aria-label="下一页题号" onClick={()=>changePage(page+1)} disabled={page>=count-1}><ChevronRight size={15}/></button>
      </div>}
      <div className="legends"><span><i className="ok-dot"/>答对</span><span><i className="no-dot"/>答错</span></div>
    </div>
    <div className="tiles">
      {shown.map((q,n)=>{
        const i=n+start
        const a=answers[i]
        return <button key={q.id} onClick={()=>go(i)}
          title={sectionLabel(q)+' · '+q.topic}
          aria-label={'第 '+(i+1)+' 题，'+(a?(a.ok?'答对':'答错'):'未答')}
          aria-current={q.id===current?'step':undefined}
          className={'tile'+(a?(a.ok?' yes':' no'):'')+(q.id===current?' current':'')}>
          {pad(i+1)}{a?.guessed&&<i/>}
        </button>
      })}
    </div>
  </section>
}

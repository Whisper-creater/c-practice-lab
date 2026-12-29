import { useEffect, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { practiceMarkdown } from '../../DeepTutor/web/lib/practice-content'
import { ArrowUp, ArrowUpRight, ChevronRight, CheckCircle2, FileCode2, History, Lightbulb, Link2,
  KeyRound, ListMinus, LoaderCircle, MessageCircle, PanelRightClose, RotateCcw, Shuffle, Sparkles, Square, X } from 'lucide-react'
import { type Msg, type Question, type Attempt, type RecordData, ask, keys, numberInTopic, onPages, onServer, followLink, hasVariant, generateVariant } from './study'
import { Mascot } from './art'
import { Explanation, IconButton, Inline } from './widgets'

type Patch = (id:string, change:Partial<RecordData>)=>void
type Stream = {id:string; content:string; abort:AbortController}
type Failed = {id:string; message:string; input:string}

function KeyDialog({custom,preset,unavailable,save,close}:{custom:boolean;preset:boolean;unavailable:boolean;save:(value:string)=>void;close:()=>void}){
  const modal=useRef<HTMLDialogElement>(null)
  const [value,edit]=useState('')
  const clean=value.trim()
  const valid=/^[!-~]+$/.test(clean)
  useEffect(()=>{modal.current?.showModal()},[])
  return <dialog ref={modal} aria-labelledby="key-title" className="dialog key-dialog" onCancel={close}
    onKeyDown={e=>e.stopPropagation()} onClick={e=>{if(e.target===modal.current)close()}}>
    <div className="dialog-inner">
      <div className="dialog-head">
        <h2 id="key-title"><KeyRound size={19}/>DeepSeek API Key</h2>
        <IconButton title="关闭" onClick={close}><X size={18}/></IconButton>
      </div>
      {unavailable?<p>未连接到 C 练习室服务，请重启本机服务后刷新页面。即使断开连接，仍然可以练习内置题目。</p>:<>
      <p>内置题库和编程自测可免费离线使用。需要加练或追问时，填入你自己的 Key。</p>
      <label htmlFor="api-key">{custom?'更换本页 Key':preset?'本机已配置，可临时换用其他 Key':'你的 API Key'}
        <a href="https://platform.deepseek.com/api_keys" target="_blank" rel="noreferrer">获取 Key<ArrowUpRight size={14}/></a>
      </label>
      <input id="api-key" type="password" autoComplete="off" maxLength={512} spellCheck={false} autoFocus
        placeholder={custom?'已填写，输入新 Key 可替换':'粘贴 DeepSeek API Key'} value={value} onChange={e=>edit(e.target.value)}
        onKeyDown={e=>{if(e.key==='Enter'&&valid&&!e.nativeEvent.isComposing)save(clean)}}/>
      {clean&&!valid&&<p className="bad-ink" role="alert">请检查 Key 是否含空格或中文字符。</p>}
      <p className="key-hint">Key 只在本页生效，刷新或关闭后清除。填写时不扣费。</p>
      <p className="key-cost">点击生成会发送本题及相关变式，追问会附上当前题目和近期对话。DeepSeek 按用量计费。</p>
      <div className="dialog-buttons">
        {custom&&<button className="text-link" onClick={()=>save('')}>{preset?'恢复本机 Key':'清除 Key'}</button>}
        <span className="flex-gap"/>
        <button className="sub-btn" onClick={close}>取消</button>
        <button className="primary" disabled={!valid} onClick={()=>save(clean)}>本页使用</button>
      </div>
      </>}
    </div>
  </dialog>
}

export function useChat(patch:Patch) {
  // Key 独立于学习记录，只在发起请求时放进本机请求头。
  const [key,setKey]=useState('')
  const [preset,setPreset]=useState(false)
  const [unavailable,setUnavailable]=useState<boolean>()
  const [settings,setSettings]=useState(false)
  const available=preset||!!key
  const configure=()=>setSettings(true)
  const dialog=settings&&unavailable!==undefined&&<KeyDialog custom={!!key} preset={preset} unavailable={unavailable} close={()=>setSettings(false)}
    save={value=>{setKey(value);setSettings(false)}}/>
  const [stream,setStream]=useState<Stream|null>(null)
  const [failed,setFailed]=useState<Failed|null>(null)
  useEffect(()=>{
    if(!onServer)return
    fetch('/api/status').then(r=>r.json()).then(v=>{
      const ready=v.app==='c-practice-lab'&&v.aiVersion===1
      setPreset(ready&&!!v.chat)
      setUnavailable(!ready)
    }).catch(()=>setUnavailable(true))
  },[])
  async function send(q:Question,rec:RecordData,answer:string,result:Attempt|undefined,content:string,again=false){
    if(!available||stream||!content.trim()) return
    const id=q.id
    const messages:Msg[]=again?[...rec.messages||[]]:[...rec.messages||[],{role:'user',content:content.trim()}]
    patch(id,{messages,input:''})
    setFailed(null)
    const abort=new AbortController()
    setStream({id,abort,content:''})
    let full=''
    try {
      await ask(q,answer,result,messages,key,abort.signal,part=>{
        full+=part
        setStream({id,abort,content:full})
      })
      if(!full.trim()) throw new Error('没有收到回答，请稍后重试。')
    } catch(e) {
      if(!abort.signal.aborted) setFailed({id,message:e instanceof Error && e.name!=='TypeError'?e.message:'未连上本地服务，请重新启动刷题页。',input:content})
    } finally {
      if(full.trim()) patch(id,{messages:[...messages,{role:'assistant',content:full+(abort.signal.aborted?'\n\n（已停止）':'')}]})
      setStream(null)
    }
  }
  const generate=(base:Question,previous:Question[],signal:AbortSignal)=>generateVariant(base,previous,key,signal)
  return {available,send,stream,failed,configure,dialog,generate,unavailable}
}

export function MorePractice({base,previous,chat,open,add}:{
  base:Question;previous:Question[];chat:ReturnType<typeof useChat>;open:(id:string)=>void;add:(q:Question)=>void
}){
  const [pending,setPending]=useState(false)
  const [error,setError]=useState('')
  const request=useRef<AbortController|null>(null)
  useEffect(()=>()=>request.current?.abort(),[])
  async function generate(){
    if(!chat.available||chat.unavailable){chat.configure();return}
    if(pending)return
    const controller=new AbortController()
    request.current=controller
    setPending(true);setError('')
    try {
      const next=await chat.generate(base,previous,controller.signal)
      if(!controller.signal.aborted)add(next)
    }catch(e){
      if(!controller.signal.aborted)setError(e instanceof Error&&e.name!=='TypeError'?e.message:'连接失败，请检查刷题服务是否在运行。')
    }finally{setPending(false)}
  }
  return <div className="more-practice">
    <div className="generate-line">
      <button className="generate-btn" disabled={pending} onClick={generate}>
        {pending?<><LoaderCircle size={16} className="spin"/>正在出题…</>:<><Sparkles size={16}/>DeepSeek 再出一题</>}
      </button>
      <small>{chat.available?'同考点单选 · 按量计费':'需填写自己的 API Key'}</small>
    </div>
    {error&&<div className="generate-error" role="alert">{error} <button className="text-link" onClick={chat.configure}>设置 Key</button></div>}
    {previous.length>0&&<details className="generated-list"><summary>已生成的同类题（{previous.length}）</summary>
      {previous.map((q,i)=><button key={q.id} onClick={()=>open(q.id)}>{i+1}. {q.prompt}</button>)}
    </details>}
  </div>
}

function Reply({value}:{value:string}) {
  return <div className="markdown"><Markdown remarkPlugins={[remarkGfm]} skipHtml
    components={{img:()=>null,a:({children})=><span>{children}</span>}}>{practiceMarkdown(value)}</Markdown></div>
}

export function Tutor({q,answer,result,rec,chat,patch,close,variant,compact,focus,replay,codeLink}:{
  q:Question; answer:string; result?:Attempt;rec:RecordData; chat:ReturnType<typeof useChat>;patch:Patch
  close:()=>void;variant:()=>void;compact:boolean;focus:number;replay?:boolean;codeLink?:string
}){
  const [omitted,setOmitted]=useState('')
  const coding=q.kind==='coding'
  const [history,setHistory]=useState(!rec.retry&&!replay)
  const text=useRef<HTMLTextAreaElement>(null)
  const content=useRef<HTMLDivElement>(null)
  const messages=rec.messages||[]
  const stream=chat.stream?.id===q.id?chat.stream:null
  const error=chat.failed?.id===q.id?chat.failed:null
  const hasDialog=messages.length>0 && (history || !!stream)
  const canOmit=q.kind==='choice'&&q.options?.length===4
  useEffect(()=>{
    if(!content.current)return
    content.current.scrollTop=hasDialog ? content.current.scrollHeight : 0
  },[messages.length,stream?.content,history])
  useEffect(()=>{
    if(result && content.current) content.current.scrollTop=0
  },[result])
  useEffect(()=>{
    if(focus && chat.available)text.current?.focus()
  },[focus,chat.available])
  function edit(value:string){
    patch(q.id,{input:value})
    if(text.current) {
      const field=text.current
      requestAnimationFrame(()=>{field.style.height='auto';field.style.height=Math.min(field.scrollHeight,130)+'px'})
    }
  }
  function prompt(value:string){
    edit(value)
    text.current?.focus()
  }
  function send(){
    if(!chat.available || chat.stream || !rec.input?.trim())return
    setHistory(true)
    chat.send(q,rec,answer,result,rec.input)
    if(text.current)text.current.style.height=''
  }
  const header=<div className="tutor-title">
    <span className="spark"><Sparkles size={18}/></span><h2>{onPages?'提示与解析':'AI 助教'}</h2>
    <span className="flex-gap"/>
    <span className="link-state"><Link2 size={13}/>已关联本题</span>
    <IconButton title="收起助教" onClick={close}>{compact?<X size={18}/>:<PanelRightClose size={17}/>}</IconButton>
  </div>
  return <aside className="tutor" aria-label={onPages?'提示与解析':'AI 助教'}>
    {header}
    <div className="assistant-scroll" ref={content}>
      {(!result||coding)&&!hasDialog && <div className="intro">
        <Mascot/>
        <h3>你好，我是小 C<span className="wave">！</span></h3>
        {onPages?<p>{coding?'先看看这道题容易出错的地方。':'卡住时可以先看提示，交卷后再看解析。'}</p>:
          coding?<p>已关联「{q.topic}」和当前代码。<br/>可以一起查错误，或逐行讲解。</p>:<p>我能看到你正在做的题目。<br/>卡住了，可以先从一个提示开始。</p>}
      </div>}
      {result&&!coding&&<div className="tutor-feedback">
        <div className="feedback-label"><span className="ai-logo"><Sparkles size={16}/></span><b>本题解析</b>
          <span className="mini-tag">{q.generated?'AI 生成':'本地'}</span></div>
        <Explanation q={q} result={result}/>
        {hasVariant(q)&&<button onClick={variant} className="go-variant"><Shuffle size={16}/>练一道同类题<ChevronRight size={15}/></button>}
      </div>}
      {(!result||coding)&&<div className={'suggestions'+(hasDialog?' mini':'')}>
        {!hasDialog&&<>
        <button className={'suggestion'+(rec.hint?' showing':'')} onClick={()=>patch(q.id,{hint:!rec.hint})}>
          <Lightbulb size={17}/>{rec.hint?'收起提示':'给我一点提示'}<ChevronRight size={15}/>
        </button>
        {rec.hint&&<p className="hint-content"><Inline text={q.hint}/></p>}
        {coding&&chat.available&&<button className="suggestion" onClick={()=>prompt('请结合我的代码和运行情况，先指出最值得检查的一行，再给一个小反例。')}><FileCode2 size={17}/>帮我检查代码<ArrowUpRight size={15}/></button>}
        {canOmit&&<button className={'suggestion'+(omitted?' showing':'')} onClick={()=>{
          setOmitted(omitted?'':keys.split('').find(k=>k!==q.answer&&k!==answer)!)
        }}><ListMinus size={17}/>{omitted?'收起排除思路':'帮我排除一个选项'}<ChevronRight size={15}/></button>}
        {omitted&&<p className="hint-content">可以先排除 {omitted}。<Inline text={q.mistakes?.[omitted]||q.hint}/></p>}
        {chat.available&&<button className="suggestion" onClick={()=>prompt(q.code?
          '请带我逐行读懂这段代码，先别告诉我答案。':'这道题考什么？请帮我梳理思路，先别告诉我答案。')}>
          {q.code?<FileCode2 size={17}/>:<MessageCircle size={17}/>}{q.code?'带我逐行读代码':'帮我梳理解题思路'}<ArrowUpRight size={15}/>
        </button>}
        </>}
      </div>}
      {messages.length>0&&!hasDialog&&<button className="history-btn" onClick={()=>setHistory(true)}><History size={14}/>查看这道题的历史对话</button>}
      {hasDialog&&<div className="chat-thread">
        <div className="thread-label">{coding?q.topic:q.parent?'同类练习':'第 '+numberInTopic(q)+' 题'} · 对话记录</div>
        {messages.map((m,i)=>m.role==='user'?<div className="bubble" key={i}>{m.content}</div>:
          <div className="assistant-message" key={i}><Reply value={m.content}/></div>)}
        {stream&&<div className="assistant-message streaming" aria-live="polite">{stream.content?<Reply value={stream.content}/>:<span className="typing"><LoaderCircle size={14} className="spin"/>小 C 正在回答…</span>}</div>}
        {error&&<div className="send-failed">{error.message}
          <button onClick={()=>chat.send(q,rec,answer,result,error.input,messages.at(-1)?.role==='user')}><RotateCcw size={14}/>重新发送</button></div>}
      </div>}
    </div>
    {!onPages&&<div className="compose-foot">
      {chat.available&&result&&!coding&&!hasDialog&&<div className="follow-actions">
        {!result.ok&&<button className="follow-chip" onClick={()=>prompt('我哪里想错了？请用我刚才的答案对比讲一遍。')}><MessageCircle size={14}/>分析我的错因</button>}
        <button className="follow-chip" onClick={()=>prompt('能不能换个例子，把这个知识点再讲一遍？')}>换个例子讲讲<ArrowUpRight size={14}/></button>
      </div>}
      {chat.available?<div className="composer">
        <textarea aria-label="向小 C 提问" ref={text} value={rec.input||''} maxLength={1800} placeholder="追问 DeepSeek，按 Enter 发送…" rows={1}
          onChange={e=>edit(e.target.value)} onKeyDown={e=>{
            if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send()}
          }}/>
        <div className="composer-bottom"><button className="model" onClick={chat.configure} title="设置 DeepSeek API Key">
          <span className="online-dot"/>DeepSeek <KeyRound size={13}/></button>
          {stream?<button className="send" aria-label="停止回答" onClick={()=>stream.abort.abort()}><Square size={13} fill="currentColor"/></button>
          :<button className="send" aria-label="发送追问" title="发送追问（Enter）" onClick={send} disabled={!!chat.stream||!rec.input?.trim()}><ArrowUp size={19} strokeWidth={2.2}/></button>}
        </div>
      </div>:onServer?<div className="offline-note"><b><CheckCircle2 size={15}/>本地解析已就绪</b>
        <button className="text-link" onClick={chat.configure}><KeyRound size={14}/>填写 DeepSeek API Key</button> 后可追问和加练。</div>:
      <div className="offline-note link-to-service">
        <a href={codeLink||followLink(q,answer,result)} rel="noreferrer" target="_blank"><Sparkles size={16}/>追问 DeepSeek<ArrowUpRight size={16}/></a>
        <p>在本机打开这道题后输入问题。若无法连接，先双击「启动刷题.cmd」。</p>
      </div>}
      <div className="privacy">{chat.stream&&!stream?'另一道题正在回答，完成后可继续提问':chat.available?(coding?'发送时会附上本题、当前代码和测试反馈':'仅在发送时将本题和对话交给 DeepSeek'):'提示与解析均可离线使用'}</div>
    </div>}
  </aside>
}

import { buildQuizFollowupConfig, type QuizQuestion } from '../../DeepTutor/web/lib/quiz-types'
import { resolveChoiceAnswerKey } from '../../DeepTutor/web/lib/quiz-question-type'
import { numericEquivalent } from '../../DeepTutor/web/lib/numeric-answer'

export type BookID = '蓝书' | '橙书' | '专题练习' | '学习通'
export type Level = 1 | 2 | 3
export type Topic = {id:string; title:string;detail:string;icon:string}
export type Difficulty = {level:0|Level; trap:boolean}
export type Filters = Difficulty & {form?:string; origin:'all'|'book'|'course'|'custom'|'example'}
export const anyDifficulty:Difficulty={level:0,trap:false}
export function readDifficulty(params:URLSearchParams):Difficulty|undefined{
  const level=Number(params.get('level')),trap=params.get('trap')==='1'
  if(level===1||level===2||level===3)return {level,trap}
  if(trap)return {level:0,trap:true}
}
export function difficultyParams({level,trap}:Difficulty){
  return [level?'level='+level:'',trap?'trap=1':''].filter(Boolean).join('&')
}
export const fitsDifficulty=(level:Level,trap:boolean,filters:Difficulty)=>
  (!filters.level||level===filters.level)&&(!filters.trap||trap)
export const clearFilters:Filters = {level:0,trap:false,origin:'all'}
export const levelNames = ['全部','基础','进阶','难题']
export type Question = {
  group: string; level:Level; trap:boolean
  id: string; book: BookID; chapter: number; topic: string; parent?: string
  prompt: string; code?: string; kind: 'choice'|'fill'|'judge'|'multi'|'coding'; options?: string[]
  blanks?:string[][]; no?:number
  original?:{prompt:string; code?:string; options?:string[]; answer:string}
  answer: string; accepts?: string[]; numeric?: boolean
  source?: string; ref?:string; program?:string; page?: number; hint: string; why: string
  mistakes?: Record<string,string>; note?: string; generated?: boolean
}
declare const __CATALOG__: {questions: Question[]; groups: Topic[]}
export const { questions, groups } = __CATALOG__
export const byId = Object.fromEntries(questions.map(q=>[q.id,q])) as Record<string,Question>
export const roots = questions.filter(q=>!q.parent)
export const topics = Object.fromEntries(groups.map(g=>[g.id,g])) as Record<string,Topic>
export const topicItems = Object.fromEntries(groups.map(g=>[g.id,roots.filter(q=>q.group===g.id)])) as Record<string,Question[]>
export const topicTitle = (q:Question) => topics[q.group].title
export const numberInTopic = (q:Question) => topicItems[q.group].findIndex(x=>x.id===(q.parent||q.id))+1
export const origin = (q:Question):Filters['origin'] => q.book==='学习通'?'course':q.source?'book':q.ref&&!q.ref.includes('延伸')?'example':'custom'
export const hasVariant = (q:Question) => !q.parent && !!byId[q.id+'-v']
export function filterList(list:Question[],f:Filters){
  return list.filter(q=>fitsDifficulty(q.level,q.trap,f)&&
    (f.origin==='all'||f.origin===origin(q)||(f.origin==='book'&&q.book==='学习通'&&q.ref))&&(!f.form||q.kind===f.form))
}
export const keys = 'ABCDEFGH'
export const blankSep='␟'
export const showAnswer=(q:Question,a:string)=>q.kind==='judge'?q.options?.[keys.indexOf(a)]??a:a.split(blankSep).join('、')
export const selectAnswer=(q:Question,value:string,key:string)=>q.kind==='multi'?
  value.includes(key)?value.replace(key,''):[...value,key].sort().join(''):key
export const completeAnswer=(q:Question,a:string)=>q.blanks?q.blanks.every((_,i)=>a.split(blankSep)[i]?.trim()):!!a.trim()
export const courseCount=roots.filter(q=>q.book==='学习通').length
export const pad = (n: number) => String(n).padStart(2, '0')
export const kindLabel = (q: Question) => ({choice:'单选题',fill:'填空题',multi:'多选题',judge:'判断题',coding:'编程题'})[q.kind]
export const sourceLabel = (q: Question) => q.generated?'AI 同类题':q.parent?'同类题':q.book==='学习通'?(q.original?'作业校订':'学习通'):q.source?'原题整理':origin(q)==='example'?(q.ref?.startsWith('习题')?'习题改编':'例题改编'):'专项练习'
export function provenance(q:Question) {
  return topicTitle(q)
}
export const sectionLabel = (q: Question) => topicTitle(q)+' · '+levelNames[q.level]+' · '+sourceLabel(q)
declare const __PAGES__:boolean
export const onPages=__PAGES__
export const onServer = !onPages && location.protocol==='http:' && location.hostname==='127.0.0.1'

export type Schedule = {
  interval_days: number; ease: number; streak: number; lapses: number; due_at: number
  last_review_at: number; review_count: number; version: number
}
export type Attempt = {answer:string; ok:boolean; guessed:boolean; at:number}
export type Msg = {role:'user'|'assistant';content:string}
export type RecordData = {
  attempts?: Attempt[]; schedule?: Schedule; draft?: string; draftGuess?:boolean; retry?: boolean; hint?: boolean
  messages?: Msg[]; input?: string
}
export type Records = Record<string, RecordData>
export type Store = {
  filters:Filters; allTopics:boolean
  round?: {mode:Mode; ids:string[]; done:string[]; cursor:string}
  generated:Record<string,Question>
  active:string; records: Records; stars: string[]; overview:Difficulty
  left: boolean; right: boolean; leftW: number; rightW: number
}
export type Mode = 'chapter'|'review'|'wrong'|'star'|'quick'
export const modeNames: Record<Mode,string>={chapter:'专题练习', review:'今日复习', wrong:'错题本', star:'我的收藏', quick:'推荐短练'}
export const storageKey = 'c-lab:v1'
const defaults: Store = {filters:clearFilters,overview:anyDifficulty,allTopics:false,active:roots[0].id, generated:{}, records:{}, stars:[], left:true, right:true, leftW:228, rightW:354}
export function loadStore(): Store {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey)||'null')
    if(!data)return defaults
    delete data.dark
    const s:Store={...defaults,...data,filters:{...clearFilters,...data.filters}}
    const active=byId[s.active]||s.generated[s.active]
    if(!active||!byId[active.parent||active.id])s.active=defaults.active
    else if(!filterList([byId[active.parent||active.id]],s.filters).length)s.filters=clearFilters
    if(s.round?.ids.some(id=>!byId[id]&&!byId[s.generated[id]?.parent||'']))delete s.round
    return s
  } catch { return defaults }
}
export const last = (r?:RecordData) => r?.attempts?.at(-1)
export const submitted = (r?:RecordData) => r?.retry?undefined:last(r)
export const wrongCount = (r?: RecordData) => r?.attempts?.filter(a=>!a.ok).length || 0
export const dueText = (due:number) => {
  const d = new Date(due*1000)
  const now = new Date()
  const left = d.getTime()-now.getTime()
  if (left<=0) return '现在复习'
  const mins = Math.max(1,Math.round(left/60000))
  if (mins<=60) return mins+' 分钟后'
  const days = Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()-new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime())/86400000)
  const hm = pad(d.getHours())+':'+pad(d.getMinutes())
  return (days===0?'今天':days===1?'明天':(d.getMonth()+1)+' 月 '+d.getDate()+' 日')+' '+hm
}
export function plans(s:Store, time:number) {
  // 保留旧版学习记录，题库中已替换的题目和关联生成题不进入新版复习。
  const generated=Object.values(s.generated).filter(q=>byId[q.parent||''])
  const history=[...questions,...generated].filter(q=>last(s.records[q.id]))
  const wrong=history.filter(q=>wrongCount(s.records[q.id])).sort((a,b)=>{
    const ar=s.records[a.id],br=s.records[b.id]
    return Number(last(ar)?.ok)-Number(last(br)?.ok) || wrongCount(br)-wrongCount(ar) || last(br)!.at-last(ar)!.at
  })
  const scheduled=history.filter(q=>s.records[q.id].schedule).sort((a,b)=>
    s.records[a.id].schedule!.due_at-s.records[b.id].schedule!.due_at)
  const due=scheduled.filter(q=>s.records[q.id].schedule!.due_at<=time/1000)
  const upcoming=scheduled.slice(due.length)
  const today=history.filter(q=>new Date(last(s.records[q.id])!.at).toDateString()===new Date(time).toDateString())
  const star=s.stars.map(id=>byId[id]||s.generated[id]).filter(q=>q&&byId[q.parent||q.id])
  return {wrong,due,upcoming,today,star}
}

// 同一主练和它的变式只选一道，另一道留给看完解析后的同类练习。
export function quickPractice(s:Store,plan:ReturnType<typeof plans>){
  const items:Question[]=[],families=new Set<string>()
  const counts={到期:0,错题:0,不确定:0,新题:0}
  function take(q:Question,reason:keyof typeof counts){
    const family=q.parent||q.id
    if(items.length>=10||families.has(family)||!fitsDifficulty(q.level,q.trap,s.overview))return
    families.add(family)
    counts[reason]++
    items.push(q)
  }
  for(const q of plan.due)take(q,'到期')
  for(const q of plan.wrong)if(!last(s.records[q.id])?.ok)take(q,'错题')
  for(const q of plan.upcoming)if(last(s.records[q.id])?.guessed)take(q,'不确定')
  // 按专题轮流补新题，优先练得少的专题，避免刚开始时连出十道指针题。
  const topics=groups.map(g=>{
    const list=topicItems[g.id].filter(q=>fitsDifficulty(q.level,q.trap,s.overview))
    const fresh=list.filter(q=>!last(s.records[q.id])&&!families.has(q.id))
    return {fresh,done:list.length-fresh.length}
  }).sort((a,b)=>a.done-b.done)
  for(let i=0;items.length<10&&topics.some(t=>t.fresh[i]);i++){
    for(const t of topics)if(t.fresh[i])take(t.fresh[i],'新题')
  }
  return {items,counts}
}

export function mistake(q:Question, input:string) {
  const normalized = input.trim().replace(/^["<]|[">]$/g,'')
  if(q.kind==='coding')return ''
  if(q.mistakes&&Object.hasOwn(q.mistakes,input))return q.mistakes[input]
  if(q.blanks) {
    const bad=q.blanks.flatMap((choices,i)=>choices.includes(input.split(blankSep)[i]?.trim())?[]:[i+1])
    return '第 '+bad.join('、')+' 空需要重看。对照每一步的结果，再核对填写顺序。'
  }
  if(q.kind==='multi') {
    const missed=[...q.answer].filter(x=>!input.includes(x)),extra=[...input].filter(x=>!q.answer.includes(x))
    return [missed.length?'漏选了 '+missed.join('、'):'',extra.length?'多选了 '+extra.join('、'):''].filter(Boolean).join('，')+'。'
  }
  return (q.mistakes&&Object.hasOwn(q.mistakes,normalized)?q.mistakes[normalized]:'') ||
    (q.kind==='fill' && input!==q.answer && input.toLowerCase()===q.answer.toLowerCase()
      ? '你写对了字母，但大小写不同。C 语言区分大写和小写。'
      : q.answer.startsWith('0') && /^0+\d+$/.test(q.answer) && Number(input)===Number(q.answer)
        ? '数值算对了，不过题目要求写出完整输出。注意格式串要求在前面补零。' : '')
}
export function asQuiz(q:Question): QuizQuestion {
  return {
    question_id:q.id, question:(q.kind==='multi'?'【多选题】':'')+q.prompt+(q.code?'\n\n```c\n'+q.code+'\n```':''),
    question_type:q.kind==='coding'?'coding':q.options?'choice':'fill_in_blank',
    options:q.options && Object.fromEntries(q.options.map((o,i)=>[keys[i],o])),
    correct_answer:showAnswer(q,q.answer), explanation:q.why+(q.note?'\n'+q.note:''),
    difficulty:levelNames[q.level],knowledge_context:[sectionLabel(q),q.topic,q.ref].filter(Boolean).join(' · ')
  }
}
export function grade(q:Question,answer:string){
  if(q.kind==='multi'||q.kind==='judge')return answer===q.answer
  if(q.blanks)return q.blanks.length===answer.split(blankSep).length&&q.blanks.every((opts,i)=>opts.includes(answer.split(blankSep)[i].trim()))
  if(q.kind==='choice') return resolveChoiceAnswerKey(q.answer,asQuiz(q).options)===answer
  if(q.numeric) {
    const verdict=numericEquivalent(answer,q.answer)
    return verdict.comparable && !verdict.ambiguous && verdict.correct
  }
  return [q.answer,...q.accepts||[]].includes(answer)
}

// Standalone HTML adaptation of HKUDS/DeepTutor scheduler.py (Apache-2.0).
// The UI has three ratings. It does not offer the separate "easy" rating.
export function localSchedule(prev:Schedule | undefined, ok:boolean, guessed:boolean, now:number):Schedule {
  let interval = prev?.interval_days ?? 1, ease = prev?.ease ?? 2.5
  let streak=prev?.streak??0, lapses=prev?.lapses??0
  if(!ok) {
    interval=10/1440; streak=0; lapses++; ease=Math.max(1.3,ease-0.2)
  } else if(guessed) {
    interval=Math.max(1,interval*1.2); streak=0; ease=Math.max(1.3,ease-0.15)
  } else {
    interval=interval<=1 || !prev?.review_count ? 3 : interval*ease; streak++
  }
  interval=Math.min(365,Number(interval.toFixed(3)))
  return {interval_days:interval,ease,streak,lapses,due_at:now+interval*86400,last_review_at:now,
    review_count:(prev?.review_count||0)+1,version:(prev?.version||0)+1}
}

// 离线页转到本机服务时，片段只携带本题和本次作答，绝不触发模型请求。
export function followLink(q:Question,answer:string,result?:Attempt) {
  const info=new URLSearchParams({ask:q.id,answer:answer.slice(0,200),sent:result?'1':'0'})
  return 'http://127.0.0.1:5191/#'+info.toString()
}
export function readFollow(){
  if(!onServer)return null
  const params=new URLSearchParams(location.hash.slice(1))
  const id=params.get('ask')||''
  if(!Object.hasOwn(byId,id))return null
  const q=byId[id], raw=(params.get('answer')||'').trim().slice(0,200)
  const answer=q.options&&(![...raw].every(k=>keys.slice(0,q.options?.length).includes(k))||(q.kind!=='multi'&&raw.length!==1))?'':raw
  const attempt=params.get('sent')==='1'&&answer?{answer,ok:grade(q,answer),guessed:false,at:Date.now()}:undefined
  return {id,answer,attempt}
}

export async function submitReview(q:Question,answer:string,guessed:boolean,previous?:Schedule){
  if(onServer) {
    try {
      const response=await fetch('/api/review',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({entry:{...asQuiz(q),correct_answer:q.answer},multi:q.kind==='multi',blanks:q.blanks,accepts:q.accepts,numeric:q.numeric,answer,guessed,previous}),
        signal:AbortSignal.timeout(2200)})
      if(response.ok) return await response.json() as {ok:boolean; schedule:Schedule}
    } catch { /* 教材练习在断网或服务关闭后仍可继续。 */ }
  }
  const ok=grade(q,answer)
  return {ok,schedule:localSchedule(previous,ok,guessed,Date.now()/1000)}
}

async function postAI(path:'/api/chat'|'/api/variant',key:string,data:unknown,signal:AbortSignal){
  if(!onServer)throw new Error('请通过「启动刷题.cmd」使用 DeepSeek。')
  const headers=new Headers({'Content-Type':'application/json'})
  if(key)headers.set('Authorization','Bearer '+key)
  const response=await fetch(path,{method:'POST',headers,redirect:'error',body:JSON.stringify(data),signal})
  if(!response.ok) {
    const info=await response.json().catch(()=>({}))
    throw new Error(info.error||'请关闭旧的刷题服务窗口，再双击「启动刷题.cmd」。')
  }
  return response
}

export async function generateVariant(base:Question,previous:Question[],key:string,signal:AbortSignal):Promise<Question>{
  const {topic,level,prompt,code,options,why,group,program}=base
  const avoid=[byId[base.id+'-v'],...previous.slice(-3)].map(q=>q.prompt+'\n'+(q.code||''))
  const response=await postAI('/api/variant',key,{topic,level,prompt,code,options,why,avoid},signal)
  const content=await response.json()
  return {...content,id:'ai-'+crypto.randomUUID(),parent:base.id,generated:true,kind:'choice',
    topic,level,group,program,trap:base.trap,book:'专题练习',chapter:0}
}

export async function ask(q:Question,answer:string,attempt:Attempt|undefined,messages:Msg[],key:string,
                          signal:AbortSignal,onText:(part:string)=>void) {
  const entry=asQuiz(q)
  if(attempt && !attempt.ok) entry.explanation=mistake(q,attempt.answer)+'\n'+entry.explanation
  if(!attempt) {
    entry.correct_answer=''
    entry.explanation='未交卷，只给提示。'+q.hint
  }
  const pack=buildQuizFollowupConfig(entry,showAnswer(q,answer),attempt?.ok??null,q.group)
  const response=await postAI('/api/chat',key,{...pack,messages:messages.slice(-15)},signal)
  if(!response.body)throw new Error('未收到回答，请稍后重试。')
  const reader=response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer=''
  while(true) {
    const {value,done}=await reader.read()
    if(done) break
    buffer+=value
    const lines=buffer.split('\n')
    buffer=lines.pop()||''
    for (const line of lines) {
      const data=JSON.parse(line)
      if(data.done) return
      if(data.text) onText(data.text)
    }
  }
  throw new Error('回答中断，已保留收到的内容。')
}

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, MousePointer2, Link2, RotateCcw, X } from 'lucide-react'
import { IconButton } from './widgets'

export type Demo='pointer'|'list'

type Frame={code:string; note:string; cells:number[]; labels:string[]; info:string; focus:number}
type Example={name:string; question:string; program:string; setup:string; frames:Frame[]}
const examples:Record<Demo,Example[]>={
  pointer:[
    {name:'指针自增',question:'ptr-focus-01',program:'fn-reverse-segment-v2',setup:'int a[] = {4, 7, 9};',frames:[
      {code:'int *p = a;',cells:[4,7,9],labels:['p','',''],focus:0,info:'*p = 4',note:'p 保存首元素的地址。看清箭头指向的格子，再看这个格子里存的值。'},
      {code:'int x = *p++;',cells:[4,7,9],labels:['','p',''],focus:1,info:'x = 4     *p = 7',note:'按 *(p++) 理解。x 取自原来的位置，这句结束时 p 已经指向 a[1]。数组没有变化。'},
      {code:'int y = (*p)++;',cells:[4,8,9],labels:['','p',''],focus:1,info:'y = 7     *p = 8',note:'括号让自增作用在 a[1] 上。y 取得旧值 7，格子里的数变成 8，p 没有动。'},
      {code:'int z = *++p;',cells:[4,8,9],labels:['','','p'],focus:2,info:'z = 9     *p = 9',note:'这次先让 p 前进一个元素，再取值。p 指向最后一个元素，不要继续向右解引用。'},
      {code:'int w = ++*p;',cells:[4,8,10],labels:['','','p'],focus:2,info:'w = 10    *p = 10',note:'等价于 ++(*p)。先把所指元素从 9 改为 10，再把新值赋给 w。'}
    ]},
    {name:'二级指针',question:'ptr-focus-06',program:'ptr-code-02-v2',setup:'int a[] = {4, 7, 9}; int *p = a;',frames:[
      {code:'int **pp = &p;',cells:[4,7,9],labels:['p','',''],focus:0,info:'pp → p → a[0]',note:'pp 存放指针变量 p 的地址。读一次 *pp 得到 p，读两次 **pp 才得到整数 4。'},
      {code:'*pp = a + 1;',cells:[4,7,9],labels:['','p',''],focus:1,info:'pp → p → a[1]',note:'给 *pp 赋地址，等价于改写 p。pp 依旧指向 p，数组里的三个值没变。'},
      {code:'**pp = 12;',cells:[4,12,9],labels:['','p',''],focus:1,info:'*p = 12    **pp = 12',note:'现在改的是最终指向的整数，变化发生在 a[1]。'},
      {code:'(*pp)++;',cells:[4,12,9],labels:['','','p'],focus:2,info:'pp → p → a[2]',note:'*pp 就是 p。让它自增会移动 p 的指向，pp 本身保持原值。'}
    ]},
    {name:'数组指针',question:'ptr-focus-03-v2',program:'fn-row-totals-v2',setup:'int a[2][3] = {{1,2,3}, {4,5,6}};',frames:[
      {code:'int (*p)[3] = a;',cells:[1,2,3,4,5,6],labels:['p','','','','',''],focus:-1,info:'p = &a[0]',note:'p 指向一整行。这一行的类型是含 3 个 int 的数组。'},
      {code:'int x = *(*p + 1);',cells:[1,2,3,4,5,6],labels:['p','','','','',''],focus:1,info:'x = 2',note:'*p 对应第 0 行。在这行内加 1，取到第 1 列元素。'},
      {code:'++p;',cells:[1,2,3,4,5,6],labels:['','','','p','',''],focus:-1,info:'p = &a[1]',note:'p 加 1 跨过整行，即 3 个 int 的空间，指向第 1 行。'},
      {code:'int y = (*p)[2];',cells:[1,2,3,4,5,6],labels:['','','','p','',''],focus:5,info:'y = 6',note:'先选中 p 指向的这一行，再取下标 2。也可以写为 *(*p + 2)。'}
    ]},
    {name:'指针数组',question:'cx-5-8',program:'ptr-code-06',setup:'int a[] = {4, 7, 9};',frames:[
      {code:'int *p[3] = {a+2, a, a+1};',cells:[4,7,9],labels:['p[1]','p[2]','p[0]'],focus:-1,info:'p[0] → a[2]    p[1] → a[0]',note:'先读 p[3]，这里有三个元素，每一个都是 int *。对比数组指针 int (*p)[3]，它只有一个指针，指向一整行。'},
      {code:'int x = *p[0];',cells:[4,7,9],labels:['p[1]','p[2]','p[0]'],focus:2,info:'x = 9',note:'先取出 p[0] 保存的地址，再解引用。p[0] 指向 a[2]，所以读到的是 9。'},
      {code:'p[1]++;',cells:[4,7,9],labels:['','p[1],p[2]','p[0]'],focus:1,info:'p[1] == p[2]',note:'p[1] 是一个独立的指针变量。它向后移动一个 int 后，与 p[2] 指向同一个元素。三个整数本身都没有变。'},
      {code:'++*p[1];',cells:[4,8,9],labels:['','p[1],p[2]','p[0]'],focus:1,info:'*p[1] = 8    *p[2] = 8',note:'这次给整数加 1。两个指针指向同一个 a[1]，所以从任一地址读取，结果都是 8。'}
    ]}
  ],
  list:[
    {name:'有序插入',question:'list-focus-08-v2',program:'list-code-06-v2',setup:'head → 10 → 30 → NULL，s 指向已分配的新结点 20。',frames:[
      {code:'Node *p = head;',cells:[10,30],labels:['head, p',''],focus:0,info:'s → 20（尚未接入）',note:'把新结点插在 10 的后面。先记下前驱 p，当前 p->next 指向 30。'},
      {code:'s->next = p->next;',cells:[10,30],labels:['head, p',''],focus:1,info:'s → 20 → 30',note:'先让新结点保存原来的后继。现在 10 和 20 的 next 都指向 30，主链尚未变化。'},
      {code:'p->next = s;',cells:[10,20,30],labels:['head, p','s',''],focus:1,info:'p → 10 → 20 → 30',note:'再把前驱接到新结点。如果把这两句颠倒，s->next 会指向 s 自己，后面的结点也就断开了。'}
    ]},
    {name:'删除中间结点',question:'list-focus-07-v2',program:'list-code-05-v2',setup:'head → 10 → 20 → 30 → NULL，p 是 10 的地址。',frames:[
      {code:'Node *q = p->next;',cells:[10,20,30],labels:['head, p','q',''],focus:1,info:'q → 20',note:'先保存待删除结点的地址。这里假设 p 和 p->next 均有效，所有结点都由 malloc 分配。'},
      {code:'p->next = q->next;',cells:[10,30],labels:['head, p',''],focus:1,info:'q → 20（已摘下）',note:'让前驱绕过 20 接到 30。现在从 head 出发只能访问 10 和 30，但 20 的空间尚未释放。'},
      {code:'free(q);  q = NULL;',cells:[10,30],labels:['head, p',''],focus:0,info:'q = NULL',note:'释放原来的 20，再清空 q。先 free(q) 再读 q->next 会访问失效对象。'}
    ]},
    {name:'删除首结点',question:'list-focus-03-v2',program:'list-code-04-v2',setup:'无哨兵结点，head 指向首个数据结点，且表非空。',frames:[
      {code:'Node *old = head;',cells:[10,20,30],labels:['head, old','',''],focus:0,info:'old → 10',note:'首结点前面没有数据结点。先用 old 保存原来的 head，方便之后释放。'},
      {code:'head = old->next;',cells:[20,30],labels:['head',''],focus:0,info:'old → 10（已摘下）',note:'更新头指针。若原表只有一个结点，这一步得到的 head 是 NULL。'},
      {code:'free(old);  old = NULL;',cells:[20,30],labels:['head',''],focus:0,info:'head → 20',note:'释放旧首结点。如果在函数中执行，记得返回新 head 并在调用处接收，或通过二级指针更新。'}
    ]},
    {name:'连续删除',question:'adv-struct-06',program:'ptr-code-05',setup:'head → 10 → 20 → 20 → NULL，删除所有值为 20 的结点。',frames:[
      {code:'Node **link = &head;',cells:[10,20,20],labels:['head','',''],focus:0,info:'link → head → 10',note:'从调用者的角度看，head 是头指针。link 保存它的地址，*link 是当前结点指针。调用 DeleteAll(&head, 20) 时，传入的正是这个地址。'},
      {code:'Node *p = *link;  link = &p->next;',cells:[10,20,20],labels:['head, p','*link',''],focus:1,info:'link → 10 的 next → 第一个 20',note:'10 要保留。让 link 记住结点 10 的 next 字段在哪。下一步给 *link 赋值，改的就是这个字段。'},
      {code:'p = *link;  *link = p->next;',cells:[10,20],labels:['head','*link'],focus:1,info:'p → 第一个 20（已摘下）',note:'第一个 20 命中。把 10 的 next 改成第二个 20 的地址。现在主链上还有一个 20。'},
      {code:'free(p);  p = *link;',cells:[10,20],labels:['head','p'],focus:1,info:'link → 10 的 next → 第二个 20',note:'删完后不要再让 link 向后移动。原来的 next 字段现在接着第二个 20，必须重新检查，否则会漏删。'},
      {code:'*link = p->next;  free(p);',cells:[10],labels:['head'],focus:0,info:'*link == NULL',note:'第二个 20 的后继是 NULL。接回这个值，再释放结点。此时 10 的 next 为空，循环结束，head 仍指向 10。'}
    ]}
  ]
}

export function MemoryDemo({group,close,drill,write,current}:{group:Demo;close:()=>void;drill?:(id:string)=>void;write:(program:string)=>void;current?:string}){
  const [tab,choose]=useState(()=>Math.max(0,examples[group].findIndex(x=>x.program===current)))
  const [pos,set]=useState(0)
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{ref.current?.showModal()},[])
  const list=group==='list',source=examples[group][tab],{frames}=source
  const frame=frames[pos],end=pos===frames.length-1,matrix=frame.cells.length===6
  const Icon=list?Link2:MousePointer2
  return <dialog className="dialog trace-dialog" ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="trace-inner">
      <div className="dialog-head"><h2><Icon size={20}/>{list?'单向链表':'指针'}图解</h2>
        <IconButton title="关闭图解" onClick={close}><X size={19}/></IconButton></div>
      <div className="diagram-tabs">{examples[group].map((v,i)=>
        <button key={i} aria-pressed={i===tab} onClick={()=>{choose(i);set(0)}}>{v.name}</button>)}</div>
      <div className="trace-setup">{source.setup}</div>
      <div className="diagram-main" aria-live="polite">
        <div className="diagram-code"><code>{frame.code}</code><small>{pos+1} / {frames.length}</small></div>
        <div className={'cells '+(list?'linked':matrix?'matrix':'')}>
          {matrix?[0,1].map(row=>{
            const selected=!!frame.labels[row*3]
            return <div className={'array-row'+(selected?' pointed':'')} key={row}>
              <small>{selected?'p → ':''}a[{row}]</small>
              {frame.cells.slice(row*3,row*3+3).map((v,col)=>
                <div key={col} className={'cell'+(row*3+col===frame.focus?' current':'')}>
                  <strong>{v}</strong><code>a[{row}][{col}]</code>
                </div>)}
            </div>
          }):frame.cells.map((v,i)=><div className={'cell'+(i===frame.focus?' current':'')} key={i}>
            <small>{frame.labels[i]}{frame.labels[i]?' ↓':''}</small>
            <strong>{v}</strong>
            {!list?<code>a[{i}]</code>:<ArrowRight className="next-edge" size={21}/>}
          </div>)}
          {list&&<code className="null-cell">NULL</code>}
        </div>
        <div className="frame-state"><code>{frame.info}</code></div>
        <p>{frame.note}</p>
      </div>
      <div className="steps"><button className="sub-btn" disabled={!pos} onClick={()=>set(pos-1)}><ChevronLeft size={16}/>上一步</button>
        <div>{frames.map((_,i)=><button key={i} aria-label={'步骤 '+(i+1)} aria-current={pos===i?'step':undefined} onClick={()=>set(i)}/>)}</div>
        <button className="primary" onClick={()=>set(end?0:pos+1)}>{end?'再看一遍':'下一步'}{end?<RotateCcw size={15}/>:<ChevronRight size={15}/>}</button>
      </div>
      <div className="demo-foot"><button onClick={()=>drill?drill(source.question):close()}>{drill?'练一道同类题':'回到本题'} <ArrowRight size={14}/></button><button onClick={()=>write(source.program)}>自己写代码 <ArrowRight size={14}/></button></div>
    </div>
  </dialog>
}

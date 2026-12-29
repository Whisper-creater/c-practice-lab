import {useEffect,useRef} from 'react'
import {EditorState} from '@codemirror/state'
import {EditorView,keymap,lineNumbers,highlightActiveLineGutter,highlightActiveLine,drawSelection} from '@codemirror/view'
import {defaultKeymap,history,historyKeymap,indentWithTab} from '@codemirror/commands'
import {bracketMatching,syntaxHighlighting,HighlightStyle,indentUnit} from '@codemirror/language'
import {closeBrackets,closeBracketsKeymap} from '@codemirror/autocomplete'
import {cpp} from '@codemirror/lang-cpp'
import {tags} from '@lezer/highlight'

const style=HighlightStyle.define([
  {tag:[tags.keyword,tags.typeName,tags.meta,tags.modifier],color:'var(--kw)'},
  {tag:tags.comment,color:'var(--subtle)',fontStyle:'italic'},
  {tag:[tags.string,tags.character],color:'var(--str)'},
  {tag:tags.number,color:'var(--num)'},
  {tag:[tags.function(tags.variableName),tags.standard(tags.variableName)],color:'var(--fn)'}
])

export function Editor({draft,change,run}:{draft:string;change:(s:string)=>void;run:()=>void}){
  const host=useRef<HTMLDivElement>(null)
  const onChange=useRef(change),onRun=useRef(run)
  onChange.current=change;onRun.current=run
  useEffect(()=>{
    if(!host.current)return
    const marker=draft.indexOf('/* 在这里补全函数 */')
    const blank=draft.indexOf('    \n',Math.max(marker,0))
    const cursor=blank>=0?blank+4:0
    const state=EditorState.create({doc:draft,selection:{anchor:cursor},
      extensions:[
        cpp(),history(),lineNumbers(),bracketMatching(),closeBrackets(),indentUnit.of('    '),
        syntaxHighlighting(style),drawSelection(),highlightActiveLineGutter(),highlightActiveLine(),
        EditorState.tabSize.of(4),
        innerWidth<=730?EditorView.lineWrapping:[],
        EditorView.contentAttributes.of({'aria-label':'编写 C 程序',spellcheck:'false',autocapitalize:'off',autocorrect:'off'}),
        keymap.of([{key:'Mod-Enter',run:()=>{onRun.current();return true}},...closeBracketsKeymap,...defaultKeymap,...historyKeymap,indentWithTab]),
        EditorView.updateListener.of(v=>{if(v.docChanged)onChange.current(v.state.doc.toString())})
      ]})
    const view=new EditorView({state,parent:host.current})
    if(innerWidth>800)view.focus()
    // 只滚动编辑器内部，保留手机上方的题目和输入要求。
    if(cursor)view.requestMeasure({
      read:v=>v.lineBlockAt(cursor).top-v.scrollDOM.clientHeight/2,
      write:(offset,v)=>{v.scrollDOM.scrollTop=Math.max(0,offset)}
    })
    return ()=>view.destroy()
  },[])
  return <div className="cm-host" ref={host}/>
}

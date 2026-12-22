
import {useState} from 'react'
import {api,pick} from './api'
import {ask} from './App'
export default function Chat({st,s,ch,back,go}:any){
  const [text,setText]=useState(''),[menu,setMenu]=useState(false)
  const send=(x:object)=>{setMenu(false);api('send',{ch,...x})}
  const name=(id:string)=>st.users.find((u:any)=>u.id===id)?.name??'CocoaFlux'
  const color=(id:string)=>s?.roles.find((r:any)=>r.id===s.members.find((m:any)=>m.id===id)?.roles.at(-1))?.color
  const rich=(t='')=>t.split(/(:\w+:|@\S+)/).map((p,i)=>{const e=s?.emotes.find((e:any)=>`:${e.name}:`===p)
    return e?<img key={i} src={e.img}/>:p.startsWith('@')?<mark key={i}>{p}</mark>:p})
  const tools:[string,()=>void][]=[
    ['Archivo',async()=>send({file:await pick('*')})],
    ['Spoiler',async()=>send({file:{...await pick('*'),spoiler:true}})],
    ['Encuesta',async()=>{const v=await ask(['Pregunta','Opción 1','Opción 2','Opción 3']);if(v)send({poll:{q:v[0],options:v.slice(1).filter(Boolean)}})}],
    ['Embed',async()=>{const v=await ask(['Título','Texto','#color']);if(v)send({embed:{title:v[0],desc:v[1],color:v[2]}})}],
    ['Community Button',async()=>{const t=await ask([[['link','Enlace'],['role','Dar rol'],['channel','Ir a canal']]]);if(!t)return
      const type=t[0],list=type==='role'?s?.roles:s?.channels.filter((c:any)=>c.kind==='text')
      const v=await ask(['Texto del botón',type==='link'?'https://…':(list??[]).map((x:any)=>[x.id,x.name])]);if(v)send({button:{label:v[0],type,target:v[1]}})}]]
  return <div className="chat" style={{backgroundImage:st.me.bg&&`url(${st.me.bg})`}}>
    <header><button onClick={back}>←</button>{s?.channels.find((c:any)=>c.id===ch)?.name??'Mensaje directo'}</header>
    <ul>{st.messages.map((m:any)=><li key={m.id} className={m.text?.match(new RegExp(`@(everyone|here|${st.me.name})`))?'ping':''}>
      {st.users.find((u:any)=>u.id===m.author)?.avatar?<img className="av" src={st.users.find((u:any)=>u.id===m.author).avatar}/>:<span className="av">🥥</span>}
      <b style={{color:color(m.author)}}>{m.bot??name(m.author)}</b><time>{new Date(m.at).toLocaleString('es',{dateStyle:'short',timeStyle:'short'})}</time><div>{rich(m.text)}</div>{m.edited&&<small> (editado)</small>}
      {m.author===st.me.id&&<button className="act" onClick={async()=>{const v=await ask(['Nuevo texto']);if(v)api('editMsg',{msg:m.id,text:v[0]})}}>✏️</button>}
      {(m.author===st.me.id||s?.owner===st.me.id)&&<button className="act" onClick={()=>api('delMsg',{msg:m.id})}>🗑</button>}
      {m.file&&<details open={!m.file.spoiler}><summary>{m.file.spoiler?'Spoiler':m.file.name}</summary>{m.file.data.startsWith('data:image/')?<img className="big" src={m.file.data}/>:<a href={m.file.data} download={m.file.name}>Descargar</a>}</details>}
      {m.embed&&<blockquote style={{borderColor:m.embed.color}}><b>{m.embed.title}</b><p>{m.embed.desc}</p></blockquote>}
      {m.poll&&<div>{m.poll.q}{m.poll.options.map((o:string,i:number)=><button key={i} className="cb" onClick={()=>api('vote',{msg:m.id,i})}>{o} ({Object.values(m.poll.votes).filter(v=>v===i).length})</button>)}</div>}
      {m.button&&<button className="cb" onClick={()=>{const b=m.button;if(b.type==='link')window.open(b.target);else if(b.type==='channel')go(b.target);else api('press',{msg:m.id})}}>{m.button.label}</button>}</li>)}</ul>
    {menu&&<div>{tools.map(([l,f])=><button key={l} onClick={f}>{l}</button>)}</div>}
    <footer><button onClick={()=>setMenu(!menu)}>＋</button><input value={text} placeholder="Mensaje" onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&text.trim()){send({text});setText('')}}}/></footer></div>
}

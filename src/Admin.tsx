import {useState} from 'react'
import {api} from './api'
import {ask} from './App'
export default function Admin({s,users}:any){
  const [q,setQ]=useState('')
  const name=(id:string)=>users.find((u:any)=>u.id===id)?.name
  const run=(a:string,x:object={})=>api(a,{server:s.id,...x})
  const store=[
    {title:'Coco Guard: bloquea palabras',kind:'guard',fields:['Palabras separadas por coma'],keys:['trigger']},
    {title:'Coco Greeter: bienvenida propia',kind:'greeter',fields:['Mensaje, usa {user}'],keys:['reply']},
    {title:'Crear bot de comandos',kind:'command',fields:['Nombre del bot','Comando, ej. !reglas','Respuesta'],keys:['name','trigger','reply']}]
  return <details><summary>Administrar y bots</summary>
    <input placeholder="🔍 Buscar bots" onChange={e=>setQ(e.target.value.toLowerCase())}/>
    {store.filter(b=>b.title.toLowerCase().includes(q)).map(b=><button key={b.kind} onClick={async()=>{const v=await ask(b.fields);if(v)run('addBot',{kind:b.kind,...Object.fromEntries(b.keys.map((k,i)=>[k,v[i]]))})}}>＋ {b.title}</button>)}
    {(s.bots??[]).map((b:any)=><button key={b.id} onClick={()=>run('delBot',{bot:b.id})}>Quitar bot {b.name}</button>)}
    <h4>Quitar roles</h4>{s.members.flatMap((m:any)=>m.roles.map((r:string)=><button key={m.id+r} onClick={()=>run('removeRole',{user:m.id,role:r})}>{name(m.id)} − {s.roles.find((x:any)=>x.id===r)?.name}</button>))}
    <h4>Baneados</h4>{s.bans.map((id:string)=><button key={id} onClick={()=>run('unban',{user:id})}>Desbanear a {name(id)}</button>)}
    <h4>Borrar</h4>{s.channels.map((c:any)=><button key={c.id} onClick={()=>confirm(`¿Borrar ${c.name}?`)&&run('delChannel',{channel:c.id})}>🗑 {c.name}</button>)}
    <button onClick={()=>confirm('¿Borrar el servidor entero?')&&run('delServer')}>🗑 Servidor</button></details>
}

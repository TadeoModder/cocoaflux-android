import {useEffect,useState} from 'react'
import {api,on,pick} from './api'
import {join,leave} from './voice'
import Chat from './Chat'
import Admin from './Admin'
export const ask=(fields:any[])=>new Promise<string[]|null>(ok=>{ // Electron no tiene prompt()
  const d=document.createElement('dialog');d.className='box'
  const inputs=fields.map(f=>{if(typeof f==='string')return Object.assign(document.createElement('input'),{placeholder:f})
    const el=document.createElement('select');f.forEach(([v,t]:string[])=>el.add(new Option(t,v)));return el})
  const b=Object.assign(document.createElement('button'),{textContent:'Aceptar',onclick:()=>{d.close();d.remove();ok(inputs.map(i=>i.value))}})
  d.oncancel=()=>{d.remove();ok(null)};d.append(...inputs,b);document.body.append(d);d.showModal()})
export default function App(){
  const [st,setSt]=useState<any>(),[sid,setSid]=useState(''),[ch,setCh]=useState(''),[found,setFound]=useState<any[]>([])
  const load=()=>api('state',{ch}).then(setSt)
  useEffect(()=>{on.sync=load;load()},[ch])
  if(!st)return null
  const {me,users,servers}=st,s=servers.find((x:any)=>x.id===sid)
  const form=async(a:string,keys:string[],labels:any[],extra={})=>{const v=await ask(labels);if(v)api(a,{...extra,...Object.fromEntries(keys.map((k,i)=>[k,v[i]]))})}
  if(ch)return <Chat st={st} s={s} ch={ch} back={()=>setCh('')} go={setCh}/>
  const profile=async(k:string)=>{const value=k==='bio'?(await ask(['Descripción']))?.[0]:(await pick()).data;if(value!==undefined)api('profile',{...me,[k]:value})}
  return <div className="layout" style={{backgroundImage:me.bg&&`url(${me.bg})`}}>
    <aside><input placeholder="🔍 Buscar servidores" onChange={e=>api('search',{q:e.target.value}).then(setFound)}/>
      {found.map(f=><button key={f.id} onClick={()=>api('join',{server:f.id}).then(()=>setSid(f.id))}>{f.name} #{f.tag}</button>)}
      <hr/>{servers.map((x:any)=><button key={x.id} onClick={()=>setSid(x.id)}>{x.icon&&<img src={x.icon}/>} {x.name}</button>)}
      <button onClick={async()=>{const v=await ask(['Nombre','Tag']);if(v)api('createServer',{name:v[0],tag:v[1],icon:(confirm('¿Añadir icono?')?(await pick()).data:'')})}}>＋ Servidor</button></aside>
    <section>{s&&<>{s.banner&&s.boosts.length>=3&&<img className="cover" src={s.banner}/>}<h2 className={s.boosts.length>=5?'gold':''}>{s.name}</h2>
      <div className="boost"><b>🚀 Nivel {[1,3,5].filter(n=>s.boosts.length>=n).length}</b> · {s.boosts.length} boosts<progress max={5} value={s.boosts.length}/>
      <div className="perks">{[[0,0,'5 emojis'],[1,1,'15 emojis'],[2,3,'30 emojis y portada'],[3,5,'50 emojis y nombre dorado']].map(([lv,need,perk]:any)=>
        <article key={lv} className={s.boosts.length>=need?'on':''}><b>Nivel {lv}</b><span>{perk}</span><small>{s.boosts.length>=need?'✔ Activo':`Faltan ${need-s.boosts.length} 🚀`}</small></article>)}</div>
      <button onClick={()=>api('boost',{server:s.id})}>{s.boosts.includes(me.id)?'Quitar mi boost':'Dar boost'}</button>
      {s.owner===me.id&&s.boosts.length>=3&&<button onClick={async()=>api('serverBanner',{server:s.id,img:(await pick()).data})}>Poner portada</button>}</div>
      {s.owner===me.id?<><button onClick={()=>form('channel',['name','cat','kind','hidden'],['🥥 • nombre','Categoría',[['text','Texto'],['voice','Voz']],[['','Visible para todos'],...s.roles.map((r:any)=>[r.id,'Oculto para '+r.name])]],{server:s.id})}>⚙ ＋ Canal</button>
        <button onClick={()=>form('role',['name','color'],['Nombre del rol','#ff8800'],{server:s.id})}>＋ Rol</button>
        <button onClick={async()=>{const v=await ask(['nombre_del_emoji']);if(v)api('emote',{server:s.id,name:v[0],img:(await pick()).data})}}>＋ Emote</button><Admin s={s} users={users}/></>
        :<button onClick={()=>api('leave',{server:s.id}).then(()=>setSid(''))}>Salir</button>}
      {[...new Set(s.channels.map((c:any)=>c.cat))].map((cat:any)=><div key={cat}><h4>{cat}</h4>{s.channels.filter((c:any)=>c.cat===cat).map((c:any)=>
        <button key={c.id} onClick={()=>c.kind==='voice'?join(c.id):setCh(c.id)}>{c.kind==='voice'?'🔊 ':''}{c.name}</button>)}</div>)}
      <button onClick={leave}>Salir de voz</button>
      <h4>Miembros</h4>{s.members.map((m:any)=>{const u=users.find((u:any)=>u.id===m.id),r=s.roles.find((r:any)=>r.id===m.roles.at(-1));return <div key={m.id} className="member" style={{color:r?.color}} title={u.bio}>{u.avatar&&<img src={u.avatar}/>} {u.name}{s.boosts.includes(u.id)&&' 🚀'}
        {s.owner===me.id&&m.id!==me.id&&['kick','ban'].map(a=><button key={a} onClick={()=>api(a,{server:s.id,user:m.id})}>{a}</button>)}
        {s.owner===me.id&&s.roles.map((r:any)=><button key={r.id} title={r.id} style={{color:r.color}} onClick={()=>api('giveRole',{server:s.id,user:m.id,role:r.id})}>＋{r.name}</button>)}</div>})}</>}</section>
    <aside>{me.banner&&<img className="banner" src={me.banner}/>}{me.avatar?<img className="me" src={me.avatar}/>:<span className="me">🥥</span>}<b>{me.name}</b><p>{me.bio}</p>
      {[['avatar','Foto'],['banner','Portada'],['bg','Fondo'],['bio','Descripción']].map(([k,l])=><button key={k} onClick={()=>profile(k)}>{l}</button>)}
      <h4>Amigos</h4>{me.friends.map((id:string)=><button key={id} onClick={()=>setCh('dm:'+[me.id,id].sort().join(':'))}>💬 {users.find((u:any)=>u.id===id).name}</button>)}
      {me.requests.map((id:string)=>{const n=users.find((u:any)=>u.id===id).name;return <button key={id} onClick={()=>api('friend',{name:n})}>Aceptar a {n}</button>})}
      <button onClick={()=>form('friend',['name'],['Usuario'])}>＋ Amigo</button></aside></div>
}

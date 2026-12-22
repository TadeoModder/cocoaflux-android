import {WebSocketServer,WebSocket} from 'ws'
import {randomUUID as uid,scryptSync,randomBytes,timingSafeEqual} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'

import {extra,mail,limit,moderate,botReply} from './extra'
const level=(s:any)=>s.boosts.length>=5?3:s.boosts.length>=3?2:s.boosts.length>=1?1:0
const FILE=process.env.DATA??'data.json'
const db:any=existsSync(FILE)?JSON.parse(readFileSync(FILE,'utf8')):{users:[],servers:[],messages:[]}
type Sock=WebSocket&{uid?:string;vc?:string}
const wss=new WebSocketServer({host:process.env.HOST,port:Number(process.env.PORT??8080),maxPayload:4e6})
const str=(v:any,max=100)=>{if(typeof v!=='string'||v.length>max)throw Error('Dato no válido');return v.trim()}
const img=(v:any)=>{const s=str(v??'',2e6);if(s&&!s.startsWith('data:image/'))throw Error('Imagen no válida');return s}
const need=(x:any,msg='No permitido')=>{if(!x)throw Error(msg);return x}
const hash=(p:string,salt:string)=>scryptSync(p,salt,32)
const user=(id:string)=>db.users.find((u:any)=>u.id===id)
const pub=({id,name,avatar,banner,bio}:any)=>({id,name,avatar,banner,bio})
const member=(s:any,u:string)=>s.members.find((m:any)=>m.id===u)
const post=(ch:string,author:string,extra:any)=>db.messages.push({id:uid(),ch,author,at:Date.now(),...extra})
const system=(s:any,text:string)=>{const c=s.channels.find((c:any)=>c.kind==='text');if(c)post(c.id,'system',{text})}
// Devuelve el servidor y canal solo si el usuario puede verlo
function access(ch:string,u:string){
  if(ch.startsWith('dm:')){const ids=ch.split(':').slice(1);need(ids.length===2&&ids.includes(u)&&user(u).friends.includes(ids.find(i=>i!==u)));return{}}
  for(const s of db.servers){const c=s.channels.find((c:any)=>c.id===ch);if(!c)continue
    const m=need(member(s,u));need(s.owner===u||!m.roles.some((r:string)=>c.hidden.includes(r)));return{s,c}}
  throw Error('Canal no encontrado')
}
const can=(ch:string,u:string)=>{try{access(ch,u);return true}catch{return false}}
function view(u:string,ch?:string){
  const me=user(u)
  const servers=db.servers.filter((s:any)=>member(s,u)).map((s:any)=>({...s,bans:s.owner===u?s.bans:[],channels:s.channels.filter((c:any)=>can(c.id,u))}))
  return{me:{...pub(me),bg:me.bg,friends:me.friends,requests:me.requests},users:db.users.map(pub),servers,
    messages:ch&&can(ch,u)?db.messages.filter((m:any)=>m.ch===ch).slice(-50):[]}
}
function run(ws:Sock,a:any):any{
  if(a.a==='login'||a.a==='register')limit(str(a.email).toLowerCase())
  if(a.a==='register'){
    const email=str(a.email).toLowerCase(),name=str(a.name,30),pass=str(a.pass)
    need(email.includes('@')&&name&&pass.length>=10,'Email, usuario y contraseña de 10+ caracteres')
    need(!db.users.some((u:any)=>u.email===email||u.name===name),'Email o usuario en uso')
    const salt=randomBytes(16).toString('hex')
    const n={id:uid(),email,name,salt,pass:hash(pass,salt).toString('hex'),avatar:img(a.avatar),banner:'',bio:'',bg:'',friends:[],requests:[]}
    db.users.push(n);if(mail(n))return{verify:true};ws.uid=n.id;return
  }
  if(a.a==='login'){
    const u=db.users.find((u:any)=>u.email===str(a.email).toLowerCase())
    need(u&&timingSafeEqual(hash(str(a.pass),u.salt),Buffer.from(u.pass,'hex')),'Email o contraseña incorrectos');if(u.code){if(!a.code)return{verify:true};need(a.code===u.code,'Código incorrecto');delete u.code}ws.uid=u.id;return
  }
  const me=need(ws.uid,'Inicia sesión'),my=user(me)
  const srv=()=>need(db.servers.find((s:any)=>s.id===a.server))
  const owned=()=>{const s=srv();need(s.owner===me);return s}
  switch(a.a){
    case 'state':return view(me,a.ch)
    case 'search':return db.servers.filter((s:any)=>(s.name+' '+s.tag).toLowerCase().includes(str(a.q).toLowerCase())).map(({id,name,tag,icon}:any)=>({id,name,tag,icon}))
    case 'createServer':db.servers.push({id:uid(),owner:me,name:need(str(a.name,50)),tag:str(a.tag??'',20),icon:img(a.icon),roles:[],emotes:[],bans:[],boosts:[],members:[{id:me,roles:[]}],
      channels:[{id:uid(),name:'👋 • bienvenida',cat:'General',kind:'text',hidden:[]}]});return
    case 'join':{const s=srv();need(!s.bans.includes(me),'Estás baneado');if(!member(s,me)){s.members.push({id:me,roles:[]});system(s,(s.welcome||'👋 Bienvenido, {user}').replace('{user}',my.name))}return}
    case 'leave':{const s=srv();need(s.owner!==me&&member(s,me));s.members=s.members.filter((m:any)=>m.id!==me);system(s,`${my.name} se fue`);return}
    case 'channel':owned().channels.push({id:uid(),name:need(str(a.name,60)),cat:str(a.cat||'General',40),kind:a.kind==='voice'?'voice':'text',hidden:a.hidden?[str(a.hidden)]:[]});return
    case 'role':owned().roles.push({id:uid(),name:need(str(a.name,30)),color:str(a.color,7)});return
    case 'giveRole':{const s=owned(),m=need(member(s,a.user));need(s.roles.some((r:any)=>r.id===a.role));if(!m.roles.includes(a.role))m.roles.push(a.role);return}
    case 'kick':case 'ban':{const s=owned();need(a.user!==me&&member(s,a.user));s.members=s.members.filter((m:any)=>m.id!==a.user);if(a.a==='ban')s.bans.push(a.user);system(s,`${user(a.user).name} fue expulsado`);return}
    case 'emote':{const s=owned(),name=str(a.name,20);need(/^\w+$/.test(name));need(s.emotes.length<[5,15,30,50][level(s)],'Sin espacio para emojis: consigue más boosts');s.emotes.push({name,img:need(img(a.img))});return}
    case 'boost':{const s=srv();need(member(s,me));if(s.boosts.includes(me))s.boosts=s.boosts.filter((i:string)=>i!==me);else{s.boosts.push(me);system(s,`🚀 ${my.name} impulsó el servidor (nivel ${level(s)})`)}return}
    case 'serverBanner':{const s=owned();need(level(s)>=2,'Necesitas nivel 2');s.banner=img(a.img);return}
    case 'send':{
      const {s}=access(str(a.ch),me),extra:any={text:str(a.text??'',2000)}
      if(a.file)extra.file={name:str(a.file.name),data:str(a.file.data,3e6),spoiler:!!a.file.spoiler}
      if(a.file)need(extra.file.data.startsWith('data:'))
      if(a.poll)extra.poll={q:str(a.poll.q),options:need(a.poll.options?.length<=10&&a.poll.options).map((o:any)=>str(o)),votes:{}}
      if(a.embed)extra.embed={title:str(a.embed.title),desc:str(a.embed.desc,1000),color:str(a.embed.color,7)}
      if(a.button){const {label,type,target}=a.button;need(s&&s.owner===me,'Solo el dueño crea botones');need(['link','role','channel'].includes(type));if(type==='link')need(str(target,300).startsWith('https://'));extra.button={label:str(label,60),type,target:str(target,300)}}
      if(s)moderate(s,extra.text,me);post(a.ch,me,extra);if(s)botReply(s,a.ch,extra.text,post);return}
    case 'vote':case 'press':{
      const m=need(db.messages.find((m:any)=>m.id===a.msg)),{s}=access(m.ch,me)
      if(a.a==='vote'){need(m.poll?.options[a.i]!==undefined);m.poll.votes[me]=a.i;return}
      const b=need(m.button);need(b.type==='role'&&s&&s.roles.some((r:any)=>r.id===b.target))
      const mem=member(s,me);if(!mem.roles.includes(b.target))mem.roles.push(b.target);return}
    case 'profile':Object.assign(my,{bio:str(a.bio??'',300),avatar:img(a.avatar),banner:img(a.banner),bg:img(a.bg)});return
    case 'friend':{const o=need(db.users.find((u:any)=>u.name===str(a.name)),'No existe');need(o.id!==me&&!my.friends.includes(o.id))
      if(my.requests.includes(o.id)){my.requests=my.requests.filter((i:string)=>i!==o.id);my.friends.push(o.id);o.friends.push(me)}else if(!o.requests.includes(me))o.requests.push(me);return}
    case 'voice':{ws.vc=undefined;if(!a.ch)return[];need(access(a.ch,me).c?.kind==='voice')
      const peers=[...wss.clients as Set<Sock>].filter(c=>c.vc===a.ch&&c.uid!==me).map(c=>c.uid);ws.vc=a.ch;return peers}
    case 'signal':for(const c of wss.clients as Set<Sock>)if(c.uid===a.to&&c.vc&&c.vc===ws.vc)c.send(JSON.stringify({signal:a.data,from:me}));return
    default:return extra(db,a,me,access)
  }
}
wss.on('connection',(ws:Sock)=>ws.on('message',raw=>{
  let a:any
  try{a=JSON.parse(String(raw));const res=run(ws,a);ws.send(JSON.stringify({id:a.id,res}))
    if(!['state','search','voice','signal','login'].includes(a.a)){writeFileSync(FILE,JSON.stringify(db));for(const c of wss.clients as Set<Sock>)if(c.uid)c.send('{"sync":1}')}
  }catch(e:any){ws.send(JSON.stringify({id:a?.id,err:e.message}))}
}))

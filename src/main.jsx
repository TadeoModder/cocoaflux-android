
import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {api,pick,serverUrl} from './api'
import App,{ask} from './App'
import './styles.css'
function Root(){
  const [ok,setOk]=useState(false),[f,set]=useState({email:'',pass:'',name:'',avatar:'',code:''})
  if(ok)return <App/>
  const inp=(k,p,type='text')=><input type={type} placeholder={p} onChange={e=>set({...f,[k]:e.target.value})}/>
  const go=a=>api(a,f).then(r=>r?.verify?alert('Escribe el código de tu correo y pulsa Entrar'):setOk(true))
  return <main className="box"><h1>CocoaFlux</h1>{inp('email','Email')}{inp('pass','Contraseña','password')}{inp('code','Código de correo (si te llegó)')}<button onClick={()=>go('login')}>Entrar</button>
    {inp('name','Usuario nuevo')}<button onClick={()=>pick().then(x=>set({...f,avatar:x.data}))}>Elegir foto</button><button onClick={()=>go('register')}>Crear cuenta</button></main>
}
createRoot(document.getElementById('root')).render(<Root/>)

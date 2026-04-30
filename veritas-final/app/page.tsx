'use client'
import { useEffect, useState, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { Noticia, Usuario } from '@/lib/types'
import Link from 'next/link'

const CATS = ['Todo','Política','Economía','Crimen','Desastres','Salud','Tecnología','Sociedad']

const vc = (s:number) => s>=75?'#00e676':s>=50?'#ffd740':'#f44336'
const vl = (s:number) => s>=75?'Alta verificación':s>=50?'En desarrollo':'No confirmada'

export default function Home() {
  const [noticias, setNoticias] = useState<Noticia[]>([])
  const [cat, setCat] = useState('Todo')
  const [sel, setSel] = useState<Noticia|null>(null)
  const [user, setUser] = useState<any>(null)
  const [usuario, setUsuario] = useState<Usuario|null>(null)
  const [showAuth, setShowAuth] = useState(false)
  const [authMode, setAuthMode] = useState<'login'|'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nombre, setNombre] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')
  const [loading, setLoading] = useState(true)
  const [easyText, setEasyText] = useState('')
  const [easyLoading, setEasyLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('resumen')
  const tickerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    checkUser()
    fetchNoticias()
    const channel = supabase.channel('noticias')
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'noticias'},
        (p) => setNoticias(prev=>[p.new as Noticia,...prev]))
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  },[])

  useEffect(() => { fetchNoticias() },[cat])

  useEffect(() => {
    const el = tickerRef.current
    if(!el) return
    const t = setInterval(()=>{
      el.scrollLeft+=1
      if(el.scrollLeft>=el.scrollWidth/2) el.scrollLeft=0
    },25)
    return ()=>clearInterval(t)
  },[noticias])

  async function checkUser() {
    const {data:{user}} = await supabase.auth.getUser()
    setUser(user)
    if(user){
      const {data} = await supabase.from('usuarios').select('*').eq('id',user.id).single()
      setUsuario(data)
    }
  }

  async function fetchNoticias() {
    setLoading(true)
    let q = supabase.from('noticias').select('*').order('created_at',{ascending:false}).limit(30)
    if(cat!=='Todo') q=q.eq('categoria',cat)
    const {data} = await q
    setNoticias(data||[])
    setLoading(false)
  }

  async function handleAuth() {
    setAuthLoading(true)
    setAuthError('')
    if(authMode==='register'){
      const {data,error} = await supabase.auth.signUp({email,password})
      if(error){setAuthError(error.message);setAuthLoading(false);return}
      if(data.user){
        await supabase.from('usuarios').insert({id:data.user.id,nombre,email,nivel:1,score:0,verificado:false})
        await checkUser()
      }
    } else {
      const {error} = await supabase.auth.signInWithPassword({email,password})
      if(error){setAuthError('Email o contraseña incorrectos');setAuthLoading(false);return}
      await checkUser()
    }
    setAuthLoading(false)
    setShowAuth(false)
    setEmail('');setPassword('');setNombre('')
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setUser(null);setUsuario(null)
  }

  async function handleEasy() {
    if(!sel) return
    setEasyLoading(true);setEasyText('')
    try {
      const res = await fetch('/api/analyze',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({type:'easy',titulo:sel.titulo,resumen:sel.resumen,puntos:sel.puntos_clave})
      })
      const d = await res.json()
      setEasyText(d.result)
    } catch { setEasyText('Error al conectar con la IA. Intenta de nuevo.') }
    setEasyLoading(false)
  }

  const breaking = noticias.find(n=>n.breaking)

  // INPUT STYLE
  const inputStyle:React.CSSProperties = {
    width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid var(--border2)',
    borderRadius:8, padding:'10px 14px', color:'var(--text)', fontSize:14,
    fontFamily:'inherit', outline:'none', marginBottom:12
  }
  const btnStyle:React.CSSProperties = {
    width:'100%', background:'var(--red)', border:'none', color:'#fff',
    padding:'11px', borderRadius:8, fontSize:14, fontWeight:600,
    cursor:'pointer', fontFamily:'inherit'
  }

  return (
    <div style={{minHeight:'100vh',background:'var(--bg)'}}>
      {/* Ambient */}
      <div style={{position:'fixed',inset:0,pointerEvents:'none',zIndex:0,background:'radial-gradient(ellipse at 15% 0%,rgba(220,38,38,0.06) 0%,transparent 45%),radial-gradient(ellipse at 85% 100%,rgba(30,64,175,0.06) 0%,transparent 45%)'}}/>

      {/* Breaking ticker */}
      {breaking && (
        <div style={{background:'var(--red)',padding:'7px 0',display:'flex',alignItems:'center',overflow:'hidden',position:'relative',zIndex:10}}>
          <div style={{background:'rgba(0,0,0,0.25)',padding:'6px 18px',fontSize:10,fontWeight:800,letterSpacing:'0.14em',whiteSpace:'nowrap',flexShrink:0,borderRight:'1px solid rgba(255,255,255,0.2)',marginRight:16}}>⚡ BREAKING</div>
          <div ref={tickerRef} style={{overflow:'hidden',flex:1,display:'flex',gap:80,whiteSpace:'nowrap'}}>
            {[...Array(4)].map((_,i)=>(
              <span key={i} style={{fontSize:12,flexShrink:0}}>{breaking.titulo} &nbsp;·&nbsp; {breaking.autor_nombre}</span>
            ))}
          </div>
        </div>
      )}

      {/* Header */}
      <header style={{borderBottom:'1px solid var(--border)',padding:'0 24px',position:'sticky',top:0,zIndex:100,background:'rgba(10,12,15,0.96)',backdropFilter:'blur(20px)',display:'flex',alignItems:'center',justifyContent:'space-between',height:58}}>
        <div style={{display:'flex',alignItems:'baseline',gap:6}}>
          <span style={{fontFamily:'Playfair Display,Georgia,serif',fontSize:22,fontWeight:700,letterSpacing:'-0.01em'}}>VERITAS</span>
          <span style={{fontSize:13,color:'var(--red)',letterSpacing:'0.18em'}}>PR</span>
          <span style={{width:1,height:18,background:'var(--border2)',margin:'0 10px'}}/>
          <span style={{fontSize:11,color:'var(--text3)',letterSpacing:'0.04em'}}>Periodismo verificado</span>
        </div>
        <div style={{display:'flex',gap:10,alignItems:'center'}}>
          <div style={{background:'var(--red-dim)',border:'1px solid rgba(220,38,38,0.25)',borderRadius:20,padding:'4px 12px',fontSize:11,color:'var(--red-light)',display:'flex',alignItems:'center',gap:5}}>
            <div style={{width:5,height:5,borderRadius:'50%',background:'var(--red)',animation:'pulse 2s infinite'}}/>En vivo
          </div>
          {user ? (
            <div style={{display:'flex',gap:8,alignItems:'center'}}>
              <Link href="/nueva-noticia" style={{background:'var(--red)',color:'#fff',padding:'6px 14px',borderRadius:6,fontSize:12,fontWeight:600}}>+ Publicar</Link>
              <div onClick={handleLogout} title="Cerrar sesión" style={{width:32,height:32,borderRadius:'50%',background:'linear-gradient(135deg,var(--red),#7f1d1d)',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',fontSize:14,fontWeight:700}}>
                {usuario?.nombre?.[0]?.toUpperCase()||'?'}
              </div>
            </div>
          ):(
            <button onClick={()=>setShowAuth(true)} style={{background:'var(--red)',border:'none',color:'#fff',padding:'7px 18px',borderRadius:6,fontSize:12,fontWeight:600,cursor:'pointer'}}>Entrar</button>
          )}
        </div>
      </header>

      <div style={{maxWidth:1160,margin:'0 auto',padding:'0 16px',display:'flex',gap:28}}>
        {/* Main */}
        <main style={{flex:1,paddingTop:22}}>
          {/* Categories */}
          <div style={{display:'flex',gap:8,overflowX:'auto',paddingBottom:14,scrollbarWidth:'none'}}>
            {CATS.map(c=>(
              <button key={c} onClick={()=>setCat(c)} style={{background:cat===c?'var(--red)':'rgba(255,255,255,0.04)',border:`1px solid ${cat===c?'var(--red)':'var(--border)'}`,color:cat===c?'#fff':'var(--text3)',padding:'6px 16px',borderRadius:20,fontSize:12,cursor:'pointer',whiteSpace:'nowrap',fontWeight:cat===c?600:400,transition:'all 0.15s',fontFamily:'inherit'}}>{c}</button>
            ))}
          </div>

          {/* News */}
          {loading ? (
            <div style={{display:'flex',flexDirection:'column',gap:14}}>
              {[...Array(4)].map((_,i)=>(
                <div key={i} style={{background:'var(--bg3)',borderRadius:12,height:130,opacity:0.4}}/>
              ))}
            </div>
          ) : noticias.length===0 ? (
            <div style={{textAlign:'center',padding:'70px 20px',color:'var(--text3)'}}>
              <div style={{fontSize:44,marginBottom:14}}>📰</div>
              <p style={{fontSize:15,marginBottom:6}}>No hay noticias aquí todavía.</p>
              {user&&<Link href="/nueva-noticia" style={{display:'inline-block',marginTop:16,background:'var(--red)',color:'#fff',padding:'8px 20px',borderRadius:6,fontSize:13,fontWeight:600}}>Publicar la primera</Link>}
            </div>
          ) : (
            <div style={{display:'flex',flexDirection:'column',gap:14}}>
              {noticias.map((n,idx)=>(
                <article key={n.id} onClick={()=>{setSel(n);setActiveTab('resumen');setEasyText('')}}
                  style={{background:'rgba(255,255,255,0.025)',border:`1px solid ${n.breaking?'rgba(220,38,38,0.3)':'var(--border)'}`,borderRadius:12,padding:'18px 20px',cursor:'pointer',transition:'all 0.18s',position:'relative',overflow:'hidden',animation:`fadeIn 0.35s ease ${idx*0.05}s both`}}
                  onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.background='rgba(255,255,255,0.05)';(e.currentTarget as HTMLElement).style.borderColor='var(--border2)'}}
                  onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background='rgba(255,255,255,0.025)';(e.currentTarget as HTMLElement).style.borderColor=n.breaking?'rgba(220,38,38,0.3)':'var(--border)'}}>
                  {n.breaking&&<div style={{position:'absolute',top:0,right:0,background:'var(--red)',padding:'3px 10px',fontSize:9,fontWeight:800,letterSpacing:'0.1em',borderBottomLeftRadius:7}}>BREAKING</div>}
                  <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10}}>
                    <span style={{background:'var(--red-dim)',border:'1px solid rgba(220,38,38,0.2)',color:'var(--red-light)',fontSize:10,padding:'2px 8px',borderRadius:4,fontWeight:600,letterSpacing:'0.06em'}}>{n.categoria?.toUpperCase()}</span>
                    <span style={{color:'var(--text3)',fontSize:11}}>·</span>
                    <span style={{color:'var(--text3)',fontSize:11}}>{new Date(n.created_at).toLocaleDateString('es-PR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</span>
                  </div>
                  <h2 style={{fontFamily:'Playfair Display,Georgia,serif',fontSize:17,fontWeight:600,lineHeight:1.45,margin:'0 0 8px',color:'#f1f5f9',letterSpacing:'-0.01em'}}>{n.titulo}</h2>
                  {n.resumen&&<p style={{fontSize:13,color:'var(--text2)',lineHeight:1.6,margin:'0 0 14px'}}>{n.resumen}</p>}
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:8}}>
                    <div style={{display:'flex',alignItems:'center',gap:6}}>
                      <div style={{width:7,height:7,borderRadius:'50%',background:vc(n.veracity_score),boxShadow:`0 0 6px ${vc(n.veracity_score)}`}}/>
                      <span style={{color:vc(n.veracity_score),fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.06em'}}>{vl(n.veracity_score)}</span>
                      <span style={{color:'var(--text3)',fontSize:11}}>·</span>
                      <span style={{color:vc(n.veracity_score),fontSize:11,fontWeight:600}}>{n.veracity_score}%</span>
                    </div>
                    <div style={{display:'flex',gap:12,alignItems:'center',fontSize:11,color:'var(--text3)'}}>
                      <span>👥 {n.validadores} validaron</span>
                      <span>📎 {n.fuentes} fuentes</span>
                      <span style={{color:'var(--text2)'}}>{n.autor_nombre}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </main>

        {/* Sidebar */}
        <aside style={{width:260,paddingTop:22,flexShrink:0}}>
          {user&&usuario&&(
            <div style={{background:'rgba(255,255,255,0.025)',border:'1px solid var(--border)',borderRadius:12,padding:16,marginBottom:14}}>
              <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
                <div style={{width:36,height:36,borderRadius:'50%',background:'linear-gradient(135deg,var(--red),#7f1d1d)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:15,fontWeight:700}}>{usuario.nombre?.[0]||'?'}</div>
                <div>
                  <div style={{fontSize:13,fontWeight:600,color:'#e2e8f0'}}>{usuario.nombre}</div>
                  <div style={{fontSize:11,color:'var(--text3)'}}>Nv.{usuario.nivel} · {usuario.score} pts</div>
                </div>
              </div>
              <div style={{background:'rgba(255,255,255,0.06)',borderRadius:4,height:4,overflow:'hidden'}}>
                <div style={{width:`${usuario.score%100}%`,height:'100%',background:'var(--red)',borderRadius:4,transition:'width 1s'}}/>
              </div>
              <Link href="/nueva-noticia" style={{display:'block',textAlign:'center',marginTop:12,background:'var(--red)',color:'#fff',padding:'8px',borderRadius:7,fontSize:12,fontWeight:600}}>+ Publicar noticia</Link>
            </div>
          )}
          <div style={{background:'rgba(255,255,255,0.025)',border:'1px solid var(--border)',borderRadius:12,padding:16,marginBottom:14}}>
            <h3 style={{fontSize:10,letterSpacing:'0.1em',color:'var(--text3)',fontWeight:600,margin:'0 0 14px',textTransform:'uppercase'}}>📊 En números</h3>
            {[
              {label:'Total noticias',value:noticias.length},
              {label:'Breaking activos',value:noticias.filter(n=>n.breaking).length},
              {label:'Alta verificación',value:noticias.filter(n=>n.veracity_score>=75).length},
              {label:'En desarrollo',value:noticias.filter(n=>n.estado==='developing').length},
            ].map((s,i)=>(
              <div key={i} style={{display:'flex',justifyContent:'space-between',padding:'8px 0',borderBottom:'1px solid var(--border)',fontSize:12}}>
                <span style={{color:'var(--text2)'}}>{s.label}</span>
                <span style={{color:'#fff',fontWeight:600}}>{s.value}</span>
              </div>
            ))}
          </div>
          <div style={{background:'rgba(220,38,38,0.05)',border:'1px solid rgba(220,38,38,0.15)',borderRadius:12,padding:16}}>
            <h3 style={{fontSize:10,letterSpacing:'0.1em',color:'var(--red-light)',fontWeight:600,margin:'0 0 10px',textTransform:'uppercase'}}>🚨 Tiempo real</h3>
            <div style={{display:'flex',alignItems:'center',gap:7,fontSize:12,color:'var(--text2)'}}>
              <div style={{width:6,height:6,borderRadius:'50%',background:'var(--red)',animation:'pulse 2s infinite'}}/>
              Conectado · actualizando en vivo
            </div>
          </div>
        </aside>
      </div>

      {/* NEWS MODAL */}
      {sel&&(
        <div style={{position:'fixed',inset:0,zIndex:200,background:'rgba(0,0,0,0.85)',backdropFilter:'blur(12px)',display:'flex',alignItems:'flex-start',justifyContent:'center',padding:'24px 16px',overflowY:'auto'}} onClick={e=>e.target===e.currentTarget&&setSel(null)}>
          <div style={{background:'#0d1117',border:'1px solid var(--border2)',borderRadius:16,width:'100%',maxWidth:660,animation:'modalIn 0.25s ease'}}>
            <div style={{padding:'20px 24px 0',borderBottom:'1px solid var(--border)'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:10}}>
                <div style={{display:'flex',gap:8}}>
                  <span style={{background:'var(--red-dim)',border:'1px solid rgba(220,38,38,0.2)',color:'var(--red-light)',fontSize:10,padding:'2px 8px',borderRadius:4,fontWeight:600,letterSpacing:'0.06em'}}>{sel.categoria?.toUpperCase()}</span>
                  {sel.breaking&&<span style={{background:'var(--red)',color:'#fff',fontSize:10,padding:'2px 8px',borderRadius:4,fontWeight:800}}>BREAKING</span>}
                </div>
                <button onClick={()=>setSel(null)} style={{background:'rgba(255,255,255,0.07)',border:'none',color:'#fff',width:28,height:28,borderRadius:'50%',cursor:'pointer',fontSize:16,display:'flex',alignItems:'center',justifyContent:'center'}}>×</button>
              </div>
              <h2 style={{fontFamily:'Playfair Display,Georgia,serif',fontSize:19,fontWeight:600,lineHeight:1.4,margin:'0 0 12px',color:'#f1f5f9'}}>{sel.titulo}</h2>
              <div style={{display:'flex',alignItems:'center',gap:8,paddingBottom:14,fontSize:12,color:'var(--text2)',flexWrap:'wrap'}}>
                <span>{sel.autor_nombre}</span>
                <span style={{color:'var(--text3)'}}>·</span>
                <div style={{display:'flex',alignItems:'center',gap:5}}>
                  <div style={{width:6,height:6,borderRadius:'50%',background:vc(sel.veracity_score)}}/>
                  <span style={{color:vc(sel.veracity_score),fontWeight:600,fontSize:11}}>{vl(sel.veracity_score)} · {sel.veracity_score}%</span>
                </div>
                <span style={{color:'var(--text3)'}}>·</span>
                <span>{new Date(sel.created_at).toLocaleDateString('es-PR',{year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'})}</span>
              </div>
              {/* Tabs */}
              <div style={{display:'flex'}}>
                {[{id:'resumen',label:'📋 Resumen'},{id:'legal',label:'⚖️ Legal'},{id:'impacto',label:'📊 Impacto'},{id:'contenido',label:'📄 Contenido'}].map(t=>(
                  <button key={t.id} onClick={()=>setActiveTab(t.id)} style={{background:'none',border:'none',borderBottom:activeTab===t.id?'2px solid var(--red)':'2px solid transparent',color:activeTab===t.id?'#fff':'var(--text3)',padding:'8px 14px',fontSize:12,cursor:'pointer',fontWeight:activeTab===t.id?600:400,letterSpacing:'0.03em',transition:'all 0.15s',fontFamily:'inherit'}}>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{padding:24}}>
              {activeTab==='resumen'&&(
                <div>
                  <p style={{fontSize:14,color:'var(--text2)',lineHeight:1.75,marginBottom:20}}>{sel.resumen||'Sin resumen disponible.'}</p>
                  {sel.puntos_clave?.length>0&&(
                    <>
                      <h4 style={{fontSize:11,letterSpacing:'0.1em',color:'var(--text3)',fontWeight:600,textTransform:'uppercase',marginBottom:10}}>Puntos clave</h4>
                      <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:20}}>
                        {sel.puntos_clave.map((p,i)=>(
                          <div key={i} style={{display:'flex',gap:10,fontSize:13,color:'var(--text2)'}}>
                            <span style={{color:'var(--red)',flexShrink:0}}>▸</span>{p}
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                  <button onClick={handleEasy} style={{width:'100%',background:'rgba(99,102,241,0.1)',border:'1px solid rgba(99,102,241,0.25)',color:'#a5b4fc',padding:'10px',borderRadius:8,fontSize:13,cursor:'pointer',fontFamily:'inherit',fontWeight:500,marginBottom:easyText?14:0}}>
                    🧒 Explícamelo fácil (como si tuviera 10 años)
                  </button>
                  {easyLoading&&(
                    <div style={{display:'flex',alignItems:'center',gap:10,color:'var(--text3)',fontSize:13,padding:14}}>
                      <div style={{width:16,height:16,border:'2px solid rgba(165,180,252,0.3)',borderTopColor:'#a5b4fc',borderRadius:'50%',animation:'spin 0.8s linear infinite'}}/>
                      La IA está simplificando...
                    </div>
                  )}
                  {easyText&&!easyLoading&&(
                    <div style={{background:'rgba(99,102,241,0.07)',border:'1px solid rgba(99,102,241,0.2)',borderRadius:8,padding:16}}>
                      <p style={{fontSize:14,color:'rgba(255,255,255,0.75)',lineHeight:1.7,margin:0}}>{easyText}</p>
                    </div>
                  )}
                </div>
              )}
              {activeTab==='legal'&&(
                <div>
                  <div style={{background:'rgba(255,193,7,0.06)',border:'1px solid rgba(255,193,7,0.2)',borderRadius:8,padding:12,marginBottom:16,fontSize:11,color:'rgba(255,193,7,0.75)',lineHeight:1.6}}>
                    ⚠️ Análisis automatizado — no constituye asesoría legal profesional
                  </div>
                  <p style={{fontSize:14,color:'var(--text2)',lineHeight:1.75}}>{sel.analisis_legal||'No hay análisis legal disponible para esta noticia.'}</p>
                </div>
              )}
              {activeTab==='impacto'&&(
                <div style={{display:'flex',flexDirection:'column',gap:18}}>
                  {[
                    {label:'💸 Impacto económico',value:sel.impacto_economico||0,color:'#22c55e'},
                    {label:'🧑‍🤝‍🧑 Impacto social',value:sel.impacto_social||0,color:'#3b82f6'},
                    {label:'🏛 Impacto político',value:sel.impacto_politico||0,color:'#a855f7'},
                  ].map(item=>(
                    <div key={item.label}>
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:6,fontSize:13}}>
                        <span style={{color:'var(--text2)'}}>{item.label}</span>
                        <span style={{color:item.color,fontWeight:600}}>{item.value}%</span>
                      </div>
                      <div style={{background:'rgba(255,255,255,0.06)',borderRadius:4,height:5,overflow:'hidden'}}>
                        <div style={{width:`${item.value}%`,height:'100%',background:item.color,borderRadius:4,transition:'width 1s'}}/>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {activeTab==='contenido'&&(
                <div style={{fontSize:14,color:'var(--text2)',lineHeight:1.85,whiteSpace:'pre-wrap'}}>{sel.contenido||'Sin contenido completo.'}</div>
              )}
            </div>

            {/* Footer */}
            <div style={{borderTop:'1px solid var(--border)',padding:'14px 24px',display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10}}>
              <span style={{fontSize:12,color:'var(--text3)'}}>¿Te ayudó esta investigación?</span>
              <div style={{display:'flex',gap:8}}>
                {['💸 $1','💸 $3','💸 $5'].map(amt=>(
                  <button key={amt} style={{background:'rgba(255,255,255,0.04)',border:'1px solid var(--border)',color:'var(--text2)',padding:'5px 12px',borderRadius:20,fontSize:12,cursor:'pointer',fontFamily:'inherit'}}>{amt}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AUTH MODAL */}
      {showAuth&&(
        <div style={{position:'fixed',inset:0,zIndex:300,background:'rgba(0,0,0,0.9)',backdropFilter:'blur(12px)',display:'flex',alignItems:'center',justifyContent:'center',padding:16}} onClick={e=>e.target===e.currentTarget&&setShowAuth(false)}>
          <div style={{background:'#0d1117',border:'1px solid var(--border2)',borderRadius:16,width:'100%',maxWidth:380,padding:28,animation:'modalIn 0.25s ease'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:22}}>
              <h2 style={{fontFamily:'Playfair Display,Georgia,serif',fontSize:20,fontWeight:700}}>{authMode==='login'?'Entrar':'Crear cuenta'}</h2>
              <button onClick={()=>setShowAuth(false)} style={{background:'rgba(255,255,255,0.07)',border:'none',color:'#fff',width:28,height:28,borderRadius:'50%',cursor:'pointer',fontSize:16}}>×</button>
            </div>
            {authMode==='register'&&(
              <input placeholder="Tu nombre" value={nombre} onChange={e=>setNombre(e.target.value)} style={inputStyle}/>
            )}
            <input type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} style={inputStyle}/>
            <input type="password" placeholder="Contraseña" value={password} onChange={e=>setPassword(e.target.value)} style={inputStyle}/>
            {authError&&<p style={{color:'var(--red-light)',fontSize:12,marginBottom:12}}>{authError}</p>}
            <button onClick={handleAuth} disabled={authLoading} style={btnStyle}>
              {authLoading?'Cargando...':(authMode==='login'?'Entrar':'Registrarse')}
            </button>
            <p style={{textAlign:'center',marginTop:14,fontSize:13,color:'var(--text3)'}}>
              {authMode==='login'?'¿No tienes cuenta? ':'¿Ya tienes cuenta? '}
              <span onClick={()=>{setAuthMode(authMode==='login'?'register':'login');setAuthError('')}} style={{color:'var(--red-light)',cursor:'pointer'}}>
                {authMode==='login'?'Regístrate':'Entra aquí'}
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

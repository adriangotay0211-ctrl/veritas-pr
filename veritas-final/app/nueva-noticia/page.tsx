'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const CATS = ['Política','Economía','Crimen','Desastres','Salud','Tecnología','Sociedad']

export default function NuevaNoticia() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [usuario, setUsuario] = useState<any>(null)
  const [titulo, setTitulo] = useState('')
  const [contenido, setContenido] = useState('')
  const [categoria, setCategoria] = useState('Política')
  const [breaking, setBreaking] = useState(false)
  const [loading, setLoading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    checkUser()
  }, [])

  async function checkUser() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/'); return }
    setUser(user)
    const { data } = await supabase.from('usuarios').select('*').eq('id', user.id).single()
    setUsuario(data)
  }

  async function handleSubmit() {
    if (!titulo.trim() || !contenido.trim()) { setError('Título y contenido son obligatorios.'); return }
    setLoading(true); setAnalyzing(true); setError('')

    // Call AI to analyze
    let aiData = { resumen: '', puntos_clave: [], analisis_legal: '', impacto_economico: 50, impacto_social: 50, impacto_politico: 50 }
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'full', titulo, contenido, categoria })
      })
      aiData = await res.json()
    } catch { /* continue without AI */ }
    setAnalyzing(false)

    const { error: dbError } = await supabase.from('noticias').insert({
      titulo: titulo.trim(),
      contenido: contenido.trim(),
      resumen: aiData.resumen || contenido.slice(0, 200),
      categoria,
      autor_id: user.id,
      autor_nombre: usuario?.nombre || 'Periodista',
      veracity_score: 50,
      estado: 'developing',
      breaking,
      fuentes: 0,
      validadores: 0,
      puntos_clave: aiData.puntos_clave || [],
      analisis_legal: aiData.analisis_legal || '',
      impacto_economico: aiData.impacto_economico || 50,
      impacto_social: aiData.impacto_social || 50,
      impacto_politico: aiData.impacto_politico || 50,
      tags: [],
    })

    if (dbError) { setError('Error al publicar. Intenta de nuevo.'); setLoading(false); return }

    // Give points to journalist
    if (usuario) {
      await supabase.from('usuarios').update({ score: (usuario.score || 0) + 10, nivel: Math.min(10, Math.floor(((usuario.score || 0) + 10) / 50) + 1) }).eq('id', user.id)
    }

    setSuccess(true); setLoading(false)
    setTimeout(() => router.push('/'), 2000)
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 8, padding: '12px 14px', color: 'var(--text)', fontSize: 14,
    fontFamily: 'inherit', outline: 'none', marginBottom: 16, resize: 'none' as const
  }

  if (success) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
      <div style={{ fontSize: 56 }}>✅</div>
      <h2 style={{ fontFamily: 'Playfair Display,Georgia,serif', fontSize: 22 }}>Noticia publicada</h2>
      <p style={{ color: 'var(--text3)', fontSize: 14 }}>La IA la analizó. Redirigiendo...</p>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <header style={{ borderBottom: '1px solid var(--border)', padding: '0 24px', height: 58, display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 10, background: 'rgba(10,12,15,0.96)', backdropFilter: 'blur(20px)' }}>
        <Link href="/" style={{ fontFamily: 'Playfair Display,Georgia,serif', fontSize: 20, fontWeight: 700 }}>
          VERITAS <span style={{ color: 'var(--red)' }}>PR</span>
        </Link>
        <Link href="/" style={{ color: 'var(--text3)', fontSize: 13 }}>← Volver</Link>
      </header>

      <div style={{ maxWidth: 680, margin: '0 auto', padding: '32px 16px' }}>
        <h1 style={{ fontFamily: 'Playfair Display,Georgia,serif', fontSize: 26, fontWeight: 700, marginBottom: 6 }}>Nueva noticia</h1>
        <p style={{ color: 'var(--text3)', fontSize: 14, marginBottom: 28 }}>La IA analizará tu noticia automáticamente al publicar.</p>

        <label style={{ fontSize: 12, color: 'var(--text3)', letterSpacing: '0.06em', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Titular *</label>
        <input value={titulo} onChange={e => setTitulo(e.target.value)} placeholder="Titular claro y directo..." style={inputStyle} />

        <label style={{ fontSize: 12, color: 'var(--text3)', letterSpacing: '0.06em', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Contenido completo *</label>
        <textarea value={contenido} onChange={e => setContenido(e.target.value)} rows={10} placeholder="Escribe el contenido completo de la noticia..." style={inputStyle} />

        <label style={{ fontSize: 12, color: 'var(--text3)', letterSpacing: '0.06em', textTransform: 'uppercase', display: 'block', marginBottom: 8 }}>Categoría</label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
          {CATS.map(c => (
            <button key={c} onClick={() => setCategoria(c)} style={{ background: categoria === c ? 'var(--red)' : 'rgba(255,255,255,0.04)', border: `1px solid ${categoria === c ? 'var(--red)' : 'var(--border)'}`, color: categoria === c ? '#fff' : 'var(--text3)', padding: '6px 14px', borderRadius: 20, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>{c}</button>
          ))}
        </div>

        <div onClick={() => setBreaking(!breaking)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: breaking ? 'rgba(220,38,38,0.1)' : 'rgba(255,255,255,0.03)', border: `1px solid ${breaking ? 'rgba(220,38,38,0.3)' : 'var(--border)'}`, borderRadius: 8, cursor: 'pointer', marginBottom: 24 }}>
          <div style={{ width: 18, height: 18, borderRadius: 4, background: breaking ? 'var(--red)' : 'transparent', border: `2px solid ${breaking ? 'var(--red)' : 'var(--border2)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>
            {breaking ? '✓' : ''}
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>⚡ Marcar como Breaking News</div>
            <div style={{ fontSize: 11, color: 'var(--text3)' }}>Solo para noticias de alto impacto inmediato</div>
          </div>
        </div>

        {error && <p style={{ color: 'var(--red-light)', fontSize: 13, marginBottom: 14 }}>{error}</p>}

        <button onClick={handleSubmit} disabled={loading} style={{ width: '100%', background: loading ? 'rgba(220,38,38,0.5)' : 'var(--red)', border: 'none', color: '#fff', padding: '13px', borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          {analyzing ? (
            <><div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />Analizando con IA...</>
          ) : loading ? 'Publicando...' : '🚀 Publicar noticia'}
        </button>

        <p style={{ textAlign: 'center', marginTop: 14, fontSize: 12, color: 'var(--text3)' }}>
          Al publicar, la IA generará resumen, puntos clave y análisis legal automáticamente.
        </p>
      </div>
    </div>
  )
}

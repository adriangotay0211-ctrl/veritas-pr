export type Noticia = {
  id: string
  titulo: string
  contenido: string
  resumen: string
  categoria: string
  autor_id: string
  autor_nombre: string
  veracity_score: number
  estado: 'developing' | 'confirmed' | 'unconfirmed'
  breaking: boolean
  fuentes: number
  validadores: number
  puntos_clave: string[]
  analisis_legal: string
  impacto_economico: number
  impacto_social: number
  impacto_politico: number
  tags: string[]
  created_at: string
}

export type Usuario = {
  id: string
  nombre: string
  email: string
  nivel: number
  score: number
  verificado: boolean
  especialidad: string
  created_at: string
}

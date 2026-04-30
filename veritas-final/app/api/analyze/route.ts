import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { type, titulo, contenido, resumen, puntos, categoria } = body

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'No API key' }, { status: 500 })

  let prompt = ''

  if (type === 'easy') {
    prompt = `Explícame esta noticia de Puerto Rico como si tuviera 10 años. Usa lenguaje muy simple, ejemplos del día a día, y termina explicando por qué importa para la gente común. Máximo 150 palabras. Usa emojis. 

Noticia: "${titulo}"
Contexto: ${resumen}
${puntos?.length ? `Puntos clave: ${puntos.join(', ')}` : ''}

Responde SOLO con la explicación, sin títulos ni formato.`
  } else {
    prompt = `Eres un editor senior de noticias de Puerto Rico. Analiza esta noticia y responde ÚNICAMENTE con un objeto JSON válido, sin markdown, sin backticks, sin texto adicional.

Noticia:
Título: ${titulo}
Categoría: ${categoria}
Contenido: ${contenido}

Responde exactamente con este formato JSON:
{
  "resumen": "resumen de 2-3 oraciones en español",
  "puntos_clave": ["punto 1", "punto 2", "punto 3"],
  "analisis_legal": "análisis de posibles implicaciones legales bajo las leyes de Puerto Rico. Si no aplica, escribe 'Esta noticia no presenta implicaciones legales directas evidentes.'",
  "impacto_economico": 50,
  "impacto_social": 60,
  "impacto_politico": 40
}

Los valores de impacto son números del 0 al 100.`
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }]
      })
    })

    const data = await response.json()
    const text = data.content?.[0]?.text || ''

    if (type === 'easy') {
      return NextResponse.json({ result: text })
    } else {
      try {
        const parsed = JSON.parse(text.replace(/```json|```/g, '').trim())
        return NextResponse.json(parsed)
      } catch {
        return NextResponse.json({
          resumen: text.slice(0, 300),
          puntos_clave: [],
          analisis_legal: '',
          impacto_economico: 50,
          impacto_social: 50,
          impacto_politico: 50
        })
      }
    }
  } catch (err) {
    return NextResponse.json({ error: 'AI error' }, { status: 500 })
  }
}

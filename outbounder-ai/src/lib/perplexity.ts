import { supabase } from '@/lib/supabase' // required for queryPerplexitySecure

interface PerplexityResponse {
  content: string
  sources?: Array<{
    title: string
    url: string
  }>
}

const PERPLEXITY_API_KEY = import.meta.env.VITE_PERPLEXITY_API_KEY
const PERPLEXITY_API_URL = 'https://api.perplexity.ai/chat/completions'

export async function queryPerplexity(query: string): Promise<PerplexityResponse> {
  try {
    const response = await fetch(PERPLEXITY_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'sonar',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that provides accurate business research. Always cite your sources.'
          },
          {
            role: 'user',
            content: query
          }
        ],
        temperature: 0.2,
        top_p: 0.9,
        max_tokens: 1000,
        stream: false,
        return_citations: true,
        search_domain_filter: [],
        search_recency_filter: 'month'
      })
    })

    if (!response.ok) {
      throw new Error(`Perplexity API error: ${response.statusText}`)
    }

    const data = await response.json()

    return {
      content: data.choices[0].message.content,
      sources: data.citations || []
    }
  } catch (error) {
    console.error('Perplexity API error:', error)
    throw error
  }
}

// Alternative: Use Supabase Edge Function for security
export async function queryPerplexitySecure(query: string): Promise<PerplexityResponse> {
  const { data, error } = await supabase.functions.invoke('perplexity-search', {
    body: { query }
  })

  if (error) throw error
  return data
}

import OpenAI from 'openai'
import { isAiBriefEnabled } from '@/lib/env'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  if (!isAiBriefEnabled) {
    return new Response('AI sales brief is disabled.', { status: 404 })
  }

  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    return new Response('Missing OPENAI_API_KEY.', { status: 500 })
  }

  const openai = new OpenAI({ apiKey })
  const {
    vin,
    year,
    make,
    model,
    trim,
    mileage,
    price,
    daysOnLot,
    warrantySummary,
    marketStats,
  } = await request.json()

  const vehicleDesc = `${year} ${make} ${model}${trim ? ' ' + trim : ''}`
  let prompt = `You are an expert automotive sales coach. Create a punchy AI sales brief for a salesperson about to show this vehicle.

Vehicle: ${vehicleDesc}
VIN: ${vin}
Price: $${Number(price).toLocaleString('en-US')}
Mileage: ${Number(mileage).toLocaleString('en-US')} miles
Days on lot: ${daysOnLot}`

  if (warrantySummary) {
    prompt += `\nWarranty summary: ${warrantySummary}`
  } else if (request && request.headers && request.headers.get && request.headers.get('x-warranty')) {
    // noop - preserve signature
  }

  if (marketStats && typeof marketStats === 'object') {
    if (marketStats.medianPrice) prompt += `\nMedian market price: $${Math.round(marketStats.medianPrice).toLocaleString()}`
    if (marketStats.activeCount) prompt += `\nActive listings nearby: ${marketStats.activeCount}`
    if (marketStats.avgMiles) prompt += `\nAverage comparable miles: ${Math.round(marketStats.avgMiles).toLocaleString()} mi`
  }

  prompt += `\n\nProvide exactly 3 bullet points that help the salesperson close the deal. Each should be specific, value-focused, and persuasive. Reference the actual vehicle details.\n\nFormat:\n• [Point 1]\n• [Point 2]\n• [Point 3]`

  const stream = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    max_completion_tokens: 400,
    stream: true,
    messages: [{ role: 'user', content: prompt }],
  })

  const encoder = new TextEncoder()
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const text = chunk.choices[0]?.delta?.content
          if (text) {
            controller.enqueue(encoder.encode(text))
          }
        }
      } finally {
        controller.close()
      }
    },
  })

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

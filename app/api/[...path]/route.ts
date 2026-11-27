import { NextRequest, NextResponse } from 'next/server'

const rawExpressUrl = process.env.EXPRESS_URL || 'http://localhost:4000'
const EXPRESS_URL = rawExpressUrl.startsWith('http') ? rawExpressUrl : `https://${rawExpressUrl}`

async function proxyToExpress(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params
  const targetUrl = `${EXPRESS_URL}/api/${path.join('/')}${req.nextUrl.search}`

  const headers = new Headers()
  const contentType = req.headers.get('content-type')
  const auth = req.headers.get('authorization')
  if (contentType) headers.set('content-type', contentType)
  if (auth) headers.set('authorization', auth)

  const hasBody = !['GET', 'HEAD'].includes(req.method)
  const body = hasBody ? await req.text() : undefined

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body,
      cache: 'no-store',
    })

    const text = await upstream.text()
    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        'content-type': upstream.headers.get('content-type') || 'application/json',
      },
    })
  } catch {
    return NextResponse.json(
      { error: 'Express backend server is unreachable. Start it with `npm run server` or `npm run dev`.' },
      { status: 502 }
    )
  }
}

export const GET = proxyToExpress
export const POST = proxyToExpress
export const PATCH = proxyToExpress
export const PUT = proxyToExpress
export const DELETE = proxyToExpress


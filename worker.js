const headers = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
}
const json = (body, status = 200) => Response.json(body, { status, headers })
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.protocol !== 'https:') return new Response(null, {status: 403})
    if (url.hostname !== 'dm40.qzz.io') return new Response(null, {status: 403})
    if (request.method !== 'GET' && request.method !== 'HEAD') return json({}, 405)
    const namespace = env.TESTMAIL_NAMESPACE?.trim()
    const key = env.TESTMAIL_API_KEY?.trim().replace(/^(?:Authorization:\s*)?Bearer\s+/i, '').trim()
    if (url.pathname === '/api/status') {
      return json({backend: 'active', namespace, namespaceConfigured: !!namespace, apiKeyConfigured: !!key})
    }
    if (url.pathname === '/api/mail') {
      if (!namespace || !key) return json({message: 'Check the Testmail secrets in Cloudflare.'}, 503)
      try {
        const upstream = new URL('https://api.testmail.app/api/json')
        upstream.searchParams.set('apikey', key)
        upstream.searchParams.set('namespace', namespace)
        const response = await fetch(upstream, {
          headers: {Accept: 'application/json', 'Cache-Control': 'no-store'},
          redirect: 'manual', signal: AbortSignal.timeout(20000)
        })
        if (response.status >= 300 && response.status < 400) {
          return json({message: 'Unexpected redirect from Testmail. Check the API endpoint.'}, 502)
        }
        if (response.status === 429) return json({message: 'Testmail rate limit reached. Pause auto-refresh and try later.'}, 429)
        if (response.status === 401 || response.status === 403) {
          return json({message: 'Testmail denied access. Check that the key is enabled for this namespace.'}, 502)
        }
        if (!response.ok) return json({message: 'Testmail returned HTTP ' + response.status + '. Check the API key and quota.'}, 502)
        const data = await response.json()
        if (data.result === 'success' && Array.isArray(data.emails)) {
          const payload = JSON.stringify({result: 'success', emails: data.emails})
          if (payload.includes(key) || payload.includes(encodeURIComponent(key))) {
            return json({message: 'A response containing credentials was blocked.'}, 502)
          }
          return new Response(payload, {headers: {...headers, 'Content-Type': 'application/json'}})
        }
      } catch (error) {
        if (error instanceof SyntaxError) return json({message: 'Testmail returned invalid JSON.'}, 502)
        if (error.name === 'TimeoutError') return json({message: 'Testmail timed out. Retry in a moment.'}, 504)
        return json({message: 'Testmail is unreachable. Try refreshing.'}, 502)
      }
      return json({message: 'Testmail could not load mail. Check your API key, namespace and quota.'}, 502)
    }
    if (url.pathname.startsWith('/api/')) return json({}, 404)
    const assets = new Request(request)
    assets.headers.delete('Authorization')
    assets.headers.delete('Cookie')
    const file = await env.ASSETS.fetch(assets)
    const result = new Response(file.body, file)
    for (const [name, value] of Object.entries(headers)) result.headers.set(name, value)
    return result
  }
}

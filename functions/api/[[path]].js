export async function onRequest(context) {
  const { request, params } = context;
  
  // CORS预检
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Target-Base',
        'Access-Control-Max-Age': '86400'
      }
    });
  }

  const targetBase = request.headers.get('X-Target-Base') || 'https://api.openai.com/v1';
  const pathArr = params.path || [];
  const pathStr = Array.isArray(pathArr) ? pathArr.join('/') : pathArr;
  const targetUrl = `${targetBase.replace(/\/$/, '')}/${pathStr}`;

  // 复制headers,移除内部头
  const headers = new Headers(request.headers);
  headers.delete('X-Target-Base');
  headers.delete('host');

  try {
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers: headers,
      body: ['GET','HEAD'].includes(request.method) ? undefined : request.body,
    });

    const respHeaders = new Headers(upstream.headers);
    respHeaders.set('Access-Control-Allow-Origin', '*');

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: respHeaders
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Proxy error: ' + err.message }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    });
  }
}

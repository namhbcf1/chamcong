// Cloudflare Pages Function - Verify Token

export async function onRequest(context) {
  const { request } = context;

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const authHeader = request.headers.get('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer.')) {
      return new Response(JSON.stringify({
        error: 'NO_TOKEN',
        message: 'Token không hợp lệ'
      }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Extract and decode token
    const token = authHeader.substring(7); // Remove 'Bearer.'
    const payload = JSON.parse(atob(token));

    // Check expiration
    if (payload.exp < Date.now()) {
      return new Response(JSON.stringify({
        error: 'TOKEN_EXPIRED',
        message: 'Token đã hết hạn'
      }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({
      success: true,
      userId: payload.userId,
      username: payload.username
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Verify Error:', error);
    return new Response(JSON.stringify({
      error: 'INVALID_TOKEN',
      message: 'Token không hợp lệ'
    }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
}

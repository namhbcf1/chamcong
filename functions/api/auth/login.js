// Cloudflare Pages Function - Login Account

export async function onRequest(context) {
  const { request, env } = context;
  const DB = env.DB || env['chamcong-db'];

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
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

  if (!DB) {
    return new Response(JSON.stringify({
      error: 'D1_BINDING_NOT_CONFIGURED',
      message: 'D1 database binding not configured.'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json();
    const { username, password } = body;

    // Validate input
    if (!username || !password) {
      return new Response(JSON.stringify({
        error: 'USERNAME_PASSWORD_REQUIRED',
        message: 'Tên đăng nhập và mật khẩu là bắt buộc'
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Hash password
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const passwordHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    // Find user
    const user = await DB.prepare(
      'SELECT id, username, email, full_name, password_hash, role FROM accounts WHERE username = ?'
    ).bind(username).first();

    if (!user) {
      return new Response(JSON.stringify({
        error: 'INVALID_CREDENTIALS',
        message: 'Tên đăng nhập hoặc mật khẩu không đúng'
      }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify password
    if (user.password_hash !== passwordHash) {
      return new Response(JSON.stringify({
        error: 'INVALID_CREDENTIALS',
        message: 'Tên đăng nhập hoặc mật khẩu không đúng'
      }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Generate token
    const token = await generateToken(user.id, user.username, user.role || 'user');

    return new Response(JSON.stringify({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.full_name,
        role: user.role || 'user',
      },
      token: token
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Login Error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
}

// Simple JWT-like token generation
async function generateToken(userId, username, role) {
  const payload = {
    userId: userId,
    username: username,
    role: role || 'user',
    exp: Date.now() + (7 * 24 * 60 * 60 * 1000) // 7 days
  };

  const tokenData = btoa(JSON.stringify(payload));
  return `Bearer.${tokenData}`;
}

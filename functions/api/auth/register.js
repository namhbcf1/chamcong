// Cloudflare Pages Function - Register Account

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
    const { username, password, email, fullName } = body;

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

    if (username.length < 3) {
      return new Response(JSON.stringify({
        error: 'USERNAME_TOO_SHORT',
        message: 'Tên đăng nhập phải có ít nhất 3 ký tự'
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (password.length < 6) {
      return new Response(JSON.stringify({
        error: 'PASSWORD_TOO_SHORT',
        message: 'Mật khẩu phải có ít nhất 6 ký tự'
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check if username already exists
    const existingUser = await DB.prepare(
      'SELECT id FROM accounts WHERE username = ?'
    ).bind(username).first();

    if (existingUser) {
      return new Response(JSON.stringify({
        error: 'USERNAME_EXISTS',
        message: 'Tên đăng nhập đã tồn tại'
      }), {
        status: 409,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Hash password using SHA-256 (simple hashing for Cloudflare Workers)
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const passwordHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    // Create new account
    const result = await DB.prepare(
      'INSERT INTO accounts (username, password_hash, email, full_name) VALUES (?, ?, ?, ?) RETURNING id, username, email, full_name, created_at'
    ).bind(username, passwordHash, email || null, fullName || null).first();

    // Generate JWT token (simplified - store in session)
    const token = await generateToken(result.id, username);

    return new Response(JSON.stringify({
      success: true,
      user: {
        id: result.id,
        username: result.username,
        email: result.email,
        fullName: result.full_name,
      },
      token: token
    }), {
      status: 201,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Register Error:', error);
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
async function generateToken(userId, username) {
  const payload = {
    userId: userId,
    username: username,
    exp: Date.now() + (7 * 24 * 60 * 60 * 1000) // 7 days
  };

  // Base64 encode the payload
  const tokenData = btoa(JSON.stringify(payload));

  // In production, you should sign this token with a secret key
  // For now, we'll use a simple format
  return `Bearer.${tokenData}`;
}

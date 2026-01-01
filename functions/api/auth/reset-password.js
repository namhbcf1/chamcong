// Cloudflare Pages Function - Reset Password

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
    const { identifier, newPassword } = body; // identifier can be username or email

    // Validate input
    if (!identifier || !newPassword) {
      return new Response(JSON.stringify({
        error: 'MISSING_FIELDS',
        message: 'Vui lòng nhập tên đăng nhập/email và mật khẩu mới'
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (newPassword.length < 6) {
      return new Response(JSON.stringify({
        error: 'PASSWORD_TOO_SHORT',
        message: 'Mật khẩu mới phải có ít nhất 6 ký tự'
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Find user by username or email
    const user = await DB.prepare(
      'SELECT id, username, email FROM accounts WHERE username = ? OR email = ?'
    ).bind(identifier, identifier).first();

    if (!user) {
      return new Response(JSON.stringify({
        error: 'USER_NOT_FOUND',
        message: 'Không tìm thấy tài khoản với thông tin này'
      }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Hash new password
    const encoder = new TextEncoder();
    const data = encoder.encode(newPassword);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const passwordHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    // Update password
    await DB.prepare(
      'UPDATE accounts SET password_hash = ?, updated_at = strftime(\'%s\', \'now\') WHERE id = ?'
    ).bind(passwordHash, user.id).run();

    return new Response(JSON.stringify({
      success: true,
      message: 'Mật khẩu đã được đặt lại thành công',
      username: user.username
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Reset Password Error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
}

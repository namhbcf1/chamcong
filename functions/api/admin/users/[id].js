// Cloudflare Pages Function - Admin: Update/Delete User

export async function onRequest(context) {
  const { request, env, params } = context;
  const DB = env.DB || env['chamcong-db'];
  const userId = params.id;

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  if (!['PUT', 'DELETE'].includes(request.method)) {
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
    // Check if user is admin
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer.')) {
      return new Response(JSON.stringify({
        error: 'UNAUTHORIZED',
        message: 'Vui lòng đăng nhập để tiếp tục'
      }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.substring(7);
    const payload = JSON.parse(atob(token));

    if (payload.role !== 'admin') {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'Bạn không có quyền truy cập'
      }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Handle DELETE
    if (request.method === 'DELETE') {
      // Prevent admin from deleting themselves
      if (parseInt(userId) === payload.userId) {
        return new Response(JSON.stringify({
          error: 'CANNOT_DELETE_SELF',
          message: 'Bạn không thể xóa chính tài khoản của mình'
        }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      await DB.prepare('DELETE FROM accounts WHERE id = ?').bind(userId).run();

      return new Response(JSON.stringify({
        success: true,
        message: 'Xóa tài khoản thành công'
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Handle PUT (Update)
    if (request.method === 'PUT') {
      const body = await request.json();
      const { username, password, email, fullName, role } = body;

      // Build update query dynamically
      let updates = [];
      let bindings = [];

      if (username !== undefined) {
        // Check if username already exists for another user
        const existing = await DB.prepare(
          'SELECT id FROM accounts WHERE username = ? AND id != ?'
        ).bind(username, userId).first();

        if (existing) {
          return new Response(JSON.stringify({
            error: 'USERNAME_EXISTS',
            message: 'Tên đăng nhập đã tồn tại'
          }), {
            status: 409,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        updates.push('username = ?');
        bindings.push(username);
      }

      if (password !== undefined && password !== '') {
        // Hash password
        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const passwordHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

        updates.push('password_hash = ?');
        bindings.push(passwordHash);
      }

      if (email !== undefined) {
        updates.push('email = ?');
        bindings.push(email || null);
      }

      if (fullName !== undefined) {
        updates.push('full_name = ?');
        bindings.push(fullName || null);
      }

      if (role !== undefined && ['admin', 'user'].includes(role)) {
        updates.push('role = ?');
        bindings.push(role);
      }

      if (updates.length === 0) {
        return new Response(JSON.stringify({
          error: 'NO_UPDATES',
          message: 'Không có thông tin nào để cập nhật'
        }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      updates.push('updated_at = strftime(\'%s\', \'now\')');
      bindings.push(userId);

      const query = `UPDATE accounts SET ${updates.join(', ')} WHERE id = ?`;
      await DB.prepare(query).bind(...bindings).run();

      // Get updated user
      const user = await DB.prepare(
        'SELECT id, username, email, full_name, role, created_at FROM accounts WHERE id = ?'
      ).bind(userId).first();

      return new Response(JSON.stringify({
        success: true,
        message: 'Cập nhật tài khoản thành công',
        user: user
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

  } catch (error) {
    console.error('Admin User Update/Delete Error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
}

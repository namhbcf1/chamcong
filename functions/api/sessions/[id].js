// Cloudflare Pages Function - Sessions API (Single Session - Update & Delete)

export async function onRequest(context) {
  const { request, env, params, data } = context;
  const user = data?.user;
  const DB = env.DB || env['chamcong-db'];
  const id = params.id;

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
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

  if (!user || !user.userId) {
    return new Response(JSON.stringify({
      error: 'UNAUTHORIZED',
      message: 'Vui lòng đăng nhập để tiếp tục'
    }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    // PUT /api/sessions/:id - Update session (only if belongs to current account)
    if (request.method === 'PUT') {
      const body = await request.json();
      const { studentId, studentName, date, startTime, endTime, amount, note } = body;

      // Verify student belongs to current account
      const student = await DB.prepare(
        'SELECT id FROM students WHERE id = ? AND account_id = ?'
      ).bind(studentId, user.userId).first();

      if (!student) {
        return new Response(JSON.stringify({
          error: 'INVALID_STUDENT',
          message: 'Học sinh không tồn tại hoặc không thuộc về tài khoản này'
        }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // First verify session exists and belongs to current account
      const existing = await DB.prepare(
        'SELECT id FROM sessions WHERE id = ? AND account_id = ?'
      ).bind(id, user.userId).first();

      if (!existing) {
        return new Response(JSON.stringify({ error: 'Session not found or access denied' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Update session
      await DB.prepare(
        'UPDATE sessions SET student_id = ?, student_name = ?, date = ?, start_time = ?, end_time = ?, amount = ?, note = ? WHERE id = ? AND account_id = ?'
      ).bind(studentId, studentName, date, startTime, endTime, amount, note || null, id, user.userId).run();

      // Fetch updated session
      const result = await DB.prepare(
        'SELECT * FROM sessions WHERE id = ? AND account_id = ?'
      ).bind(id, user.userId).first();

      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // DELETE /api/sessions/:id - Delete session (only if belongs to current account)
    if (request.method === 'DELETE') {
      const result = await DB.prepare(
        'DELETE FROM sessions WHERE id = ? AND account_id = ?'
      ).bind(id, user.userId).run();

      if (result.changes === 0) {
        return new Response(JSON.stringify({ error: 'Session not found or access denied' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('API Error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
}

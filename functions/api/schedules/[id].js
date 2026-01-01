// Cloudflare Pages Function - Schedules API (Single Schedule - Update & Delete)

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
    // PUT /api/schedules/:id - Update schedule (only if belongs to current account)
    if (request.method === 'PUT') {
      const body = await request.json();
      const { studentId, studentName, dayOfWeek, startTime, endTime, isActive } = body;

      // Verify student belongs to current account if studentId is provided
      if (studentId) {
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
      }

      // First verify schedule exists and belongs to current account
      const existing = await DB.prepare(
        'SELECT id FROM schedules WHERE id = ? AND account_id = ?'
      ).bind(id, user.userId).first();

      if (!existing) {
        return new Response(JSON.stringify({ error: 'Schedule not found or access denied' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Update schedule
      await DB.prepare(
        'UPDATE schedules SET student_id = ?, student_name = ?, day_of_week = ?, start_time = ?, end_time = ?, is_active = ? WHERE id = ? AND account_id = ?'
      ).bind(studentId, studentName, dayOfWeek, startTime, endTime, isActive !== undefined ? isActive : 1, id, user.userId).run();

      // Fetch updated schedule
      const result = await DB.prepare(
        'SELECT * FROM schedules WHERE id = ? AND account_id = ?'
      ).bind(id, user.userId).first();

      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // DELETE /api/schedules/:id - Delete schedule (only if belongs to current account)
    if (request.method === 'DELETE') {
      const result = await DB.prepare(
        'DELETE FROM schedules WHERE id = ? AND account_id = ?'
      ).bind(id, user.userId).run();

      if (result.changes === 0) {
        return new Response(JSON.stringify({ error: 'Schedule not found or access denied' }), {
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

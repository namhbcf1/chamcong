// Cloudflare Pages Function - Schedules API (List & Create)

export async function onRequest(context) {
  const { request, env, data } = context;
  const user = data?.user;
  const DB = env.DB || env['chamcong-db'];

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
    // GET /api/schedules - Get all schedules for current account
    if (request.method === 'GET') {
      const result = await DB.prepare(
        'SELECT * FROM schedules WHERE account_id = ? AND is_active = 1 ORDER BY day_of_week, start_time'
      ).bind(user.userId).all();

      return new Response(JSON.stringify(result.results || []), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // POST /api/schedules - Create new schedule for current account
    if (request.method === 'POST') {
      const body = await request.json();
      const { studentId, studentName, dayOfWeek, startTime, endTime } = body;

      if (!studentId || !studentName || dayOfWeek === undefined || !startTime || !endTime) {
        return new Response(JSON.stringify({ error: 'Missing required fields' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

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

      const result = await DB.prepare(
        'INSERT INTO schedules (account_id, student_id, student_name, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?) RETURNING *'
      ).bind(user.userId, studentId, studentName, dayOfWeek, startTime, endTime).first();

      return new Response(JSON.stringify(result), {
        status: 201,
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

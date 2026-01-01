// Cloudflare Pages Function - Sessions API (List & Create)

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
    const url = new URL(request.url);

    // GET /api/sessions - Get all sessions for current account (with optional month filter)
    if (request.method === 'GET') {
      const month = url.searchParams.get('month');

      let stmt;

      if (month) {
        stmt = DB.prepare(
          'SELECT * FROM sessions WHERE account_id = ? AND date LIKE ? ORDER BY date DESC, created_at DESC'
        ).bind(user.userId, `${month}%`);
      } else {
        stmt = DB.prepare(
          'SELECT * FROM sessions WHERE account_id = ? ORDER BY date DESC, created_at DESC'
        ).bind(user.userId);
      }

      const result = await stmt.all();
      return new Response(JSON.stringify(result.results || []), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // POST /api/sessions - Create new session for current account
    if (request.method === 'POST') {
      const body = await request.json();
      const { studentId, studentName, date, startTime, endTime, amount, note } = body;

      if (!studentId || !studentName || !date || !startTime || !endTime || !amount) {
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
        'INSERT INTO sessions (account_id, student_id, student_name, date, start_time, end_time, amount, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *'
      ).bind(user.userId, studentId, studentName, date, startTime, endTime, amount, note || null).first();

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

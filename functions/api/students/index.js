// Cloudflare Pages Function - Students API (List & Create)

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
    // GET /api/students - Get all students for current account
    if (request.method === 'GET') {
      const result = await DB.prepare(
        'SELECT * FROM students WHERE account_id = ? ORDER BY created_at DESC'
      ).bind(user.userId).all();

      return new Response(JSON.stringify(result.results || []), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // POST /api/students - Create new student for current account
    if (request.method === 'POST') {
      const body = await request.json();
      const { name, rate, color } = body;

      if (!name || !rate) {
        return new Response(JSON.stringify({ error: 'Name and rate are required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Default color if not provided
      const studentColor = color || '#3B82F6'; // Default blue

      // Insert student
      const insertResult = await DB.prepare(
        'INSERT INTO students (account_id, name, rate, color) VALUES (?, ?, ?, ?)'
      ).bind(user.userId, name, parseFloat(rate), studentColor).run();

      if (!insertResult.success || !insertResult.meta.last_row_id) {
        return new Response(JSON.stringify({ error: 'Failed to create student' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Fetch created student
      const result = await DB.prepare(
        'SELECT * FROM students WHERE id = ?'
      ).bind(insertResult.meta.last_row_id).first();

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

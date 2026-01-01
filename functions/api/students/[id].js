// Cloudflare Pages Function - Students API (Single Student - Update & Delete)

export async function onRequest(context) {
  const { request, env, params, data } = context;
  const user = data?.user;
  const DB = env.DB || env['chamcong-db'];
  
  // Get ID from params or extract from URL
  let id = params?.id;
  if (!id) {
    const url = new URL(request.url);
    const pathParts = url.pathname.split('/');
    id = pathParts[pathParts.length - 1];
  }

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
    // PUT /api/students/:id - Update student (only if belongs to current account)
    if (request.method === 'PUT') {
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { name, rate, color } = body;

      // Log received data for debugging
      console.log('Update request received:', { name, rate, color, studentId: id, userId: user.userId });

      // Validate required fields
      if (!name || name.trim() === '') {
        return new Response(JSON.stringify({ error: 'Name is required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      if (rate === undefined || rate === null || isNaN(parseFloat(rate))) {
        return new Response(JSON.stringify({ error: 'Valid rate is required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Validate and normalize color
      let studentColor = color || '#3B82F6';
      // Ensure color is a valid hex color
      if (typeof studentColor === 'string' && studentColor.startsWith('#')) {
        studentColor = studentColor.trim();
      } else if (typeof studentColor === 'string') {
        // If color doesn't start with #, add it
        studentColor = '#' + studentColor.trim();
      } else {
        studentColor = '#3B82F6'; // Default fallback
      }

      console.log('Normalized color:', studentColor);

      // First verify student exists and belongs to current account
      const studentIdInt = parseInt(id);
      if (!id || isNaN(studentIdInt)) {
        return new Response(JSON.stringify({ error: 'Invalid student ID' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Check if student exists
      const existing = await DB.prepare(
        'SELECT id FROM students WHERE id = ? AND account_id = ?'
      ).bind(studentIdInt, user.userId).first();

      if (!existing) {
        return new Response(JSON.stringify({ error: 'Student not found or access denied' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Update student
      const rateFloat = parseFloat(rate);
      const trimmedName = name.trim();
      
      console.log('Preparing UPDATE query with:', {
        name: trimmedName,
        rate: rateFloat,
        color: studentColor,
        id: studentIdInt,
        accountId: user.userId
      });
      
      try {
        const updateResult = await DB.prepare(
          'UPDATE students SET name = ?, rate = ?, color = ? WHERE id = ? AND account_id = ?'
        ).bind(trimmedName, rateFloat, studentColor, studentIdInt, user.userId).run();

        console.log('Update result:', updateResult);

        // Fetch updated student
        const result = await DB.prepare(
          'SELECT * FROM students WHERE id = ? AND account_id = ?'
        ).bind(studentIdInt, user.userId).first();

        if (!result) {
          return new Response(JSON.stringify({ error: 'Student not found after update' }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        return new Response(JSON.stringify(result), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      } catch (updateError) {
        console.error('Update query error:', updateError);
        console.error('Update error stack:', updateError.stack);
        console.error('Update parameters:', { trimmedName, rateFloat, studentColor, studentIdInt, userId: user.userId });
        return new Response(JSON.stringify({ 
          error: 'Failed to update student',
          details: updateError.message,
          stack: updateError.stack
        }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // DELETE /api/students/:id - Delete student (only if belongs to current account)
    if (request.method === 'DELETE') {
      // Check if student exists and belongs to current account
      const student = await DB.prepare(
        'SELECT * FROM students WHERE id = ? AND account_id = ?'
      ).bind(id, user.userId).first();

      if (!student) {
        return new Response(JSON.stringify({ error: 'Student not found or access denied' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Delete student (sessions will be deleted via CASCADE)
      await DB.prepare('DELETE FROM students WHERE id = ? AND account_id = ?').bind(id, user.userId).run();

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
    console.error('Error stack:', error.stack);
    console.error('Request method:', request.method);
    console.error('Request URL:', request.url);
    console.error('Params:', JSON.stringify(params));
    console.error('Student ID:', id);
    console.error('User ID:', user?.userId);
    console.error('DB available:', !!DB);
    
    // Return more detailed error for debugging
    return new Response(JSON.stringify({ 
      error: error.message || 'Internal server error',
      errorType: error.constructor?.name,
      url: request.url,
      method: request.method,
      studentId: id,
      hasDB: !!DB,
      hasUser: !!user,
      details: error.stack
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
}

// Test endpoint to check D1 binding
export async function onRequest(context) {
  const { env } = context;
  const DB = env.DB;

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json',
  };

  if (!DB) {
    return new Response(JSON.stringify({
      status: 'error',
      message: 'D1 binding NOT configured',
      instruction: 'Please go to Cloudflare Dashboard > Pages > chamcong > Settings > Functions > D1 Database bindings > Add binding (Variable: DB, Database: chamcong-db)'
    }), {
      status: 500,
      headers: corsHeaders,
    });
  }

  try {
    // Test query
    const result = await DB.prepare('SELECT 1 as test').first();
    return new Response(JSON.stringify({
      status: 'success',
      message: 'D1 binding is configured correctly!',
      test: result
    }), {
      headers: corsHeaders,
    });
  } catch (error) {
    return new Response(JSON.stringify({
      status: 'error',
      message: 'D1 binding exists but query failed',
      error: error.message
    }), {
      status: 500,
      headers: corsHeaders,
    });
  }
}







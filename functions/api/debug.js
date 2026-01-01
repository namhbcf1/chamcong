// Debug endpoint to check D1 binding and test queries
export async function onRequest(context) {
  const { request, env, data } = context;
  const user = data?.user;
  const DB = env.DB || env['chamcong-db'];

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json',
  };

  const debug = {
    hasDB: !!DB,
    hasUser: !!user,
    userId: user?.userId,
    envKeys: Object.keys(env),
    timestamp: new Date().toISOString(),
  };

  if (!DB) {
    return new Response(JSON.stringify({
      ...debug,
      status: 'error',
      message: 'D1 binding NOT configured',
      instruction: 'Go to Cloudflare Dashboard > Pages > chamcong > Settings > Functions > D1 Database bindings > Add binding (Variable: DB, Database: chamcong-db)'
    }), {
      status: 500,
      headers: corsHeaders,
    });
  }

  try {
    // Test simple query
    const testQuery = await DB.prepare('SELECT 1 as test').first();
    
    // Test accounts table
    let accountsCount = 0;
    try {
      const accountsResult = await DB.prepare('SELECT COUNT(*) as count FROM accounts').first();
      accountsCount = accountsResult?.count || 0;
    } catch (e) {
      debug.accountsError = e.message;
    }

    // Test students table
    let studentsCount = 0;
    try {
      const studentsResult = await DB.prepare('SELECT COUNT(*) as count FROM students').first();
      studentsCount = studentsResult?.count || 0;
    } catch (e) {
      debug.studentsError = e.message;
    }

    return new Response(JSON.stringify({
      ...debug,
      status: 'success',
      message: 'D1 binding is working!',
      testQuery,
      accountsCount,
      studentsCount,
    }), {
      headers: corsHeaders,
    });
  } catch (error) {
    return new Response(JSON.stringify({
      ...debug,
      status: 'error',
      message: 'D1 query failed',
      error: error.message,
      stack: error.stack,
    }), {
      status: 500,
      headers: corsHeaders,
    });
  }
}



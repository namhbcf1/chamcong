// Middleware to verify authentication token

export async function onRequest(context) {
  const { request, next, data } = context;

  // Skip auth for auth endpoints
  if (request.url.includes('/api/auth/')) {
    return next();
  }

  // Skip OPTIONS requests
  if (request.method === 'OPTIONS') {
    return next();
  }

  // Check for Authorization header
  const authHeader = request.headers.get('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer.')) {
    return new Response(JSON.stringify({
      error: 'UNAUTHORIZED',
      message: 'Vui lòng đăng nhập để tiếp tục'
    }), {
      status: 401,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  try {
    // Extract and decode token
    const token = authHeader.substring(7);
    const payload = JSON.parse(atob(token));

    // Check expiration
    if (payload.exp < Date.now()) {
      return new Response(JSON.stringify({
        error: 'TOKEN_EXPIRED',
        message: 'Phiên đăng nhập đã hết hạn'
      }), {
        status: 401,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }

    // Attach user info to data object for use in handlers
    data.user = {
      userId: payload.userId,
      username: payload.username,
      role: payload.role || 'user'
    };

    return next();
  } catch (error) {
    return new Response(JSON.stringify({
      error: 'INVALID_TOKEN',
      message: 'Token không hợp lệ'
    }), {
      status: 401,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }
}

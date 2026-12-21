const FLAME_COOKIE_NAME = 'flame_device';
const VISITOR_COOKIE_NAME = 'visitor_device';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function getDeviceId(request, cookieName) {
  const cookieHeader = request.headers.get('Cookie') || '';
  const cookie = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`));
  const value = cookie?.slice(cookieName.length + 1);
  return value && /^[\da-f-]{36}$/i.test(value) ? value : null;
}

function deviceCookie(cookieName, deviceId) {
  return `${cookieName}=${deviceId}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE}`;
}

function jsonResponse(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}

async function handleFlames(request, env) {
  if (!env.DB) return jsonResponse({ error: 'D1 database is not configured.' }, 503);
  if (request.method !== 'GET' && request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, { Allow: 'GET, POST' });
  }

  let deviceId = getDeviceId(request, FLAME_COOKIE_NAME);
  const setCookie = !deviceId;
  if (!deviceId) deviceId = crypto.randomUUID();

  try {
    let hasSupported = false;
    if (request.method === 'POST') {
      await env.DB
        .prepare('INSERT OR IGNORE INTO flame_supporters (device_id) VALUES (?)')
        .bind(deviceId)
        .run();
      hasSupported = true;
    } else {
      const existing = await env.DB
        .prepare('SELECT 1 AS supported FROM flame_supporters WHERE device_id = ? LIMIT 1')
        .bind(deviceId)
        .first();
      hasSupported = Boolean(existing);
    }

    const row = await env.DB
      .prepare(`
        SELECT
          (SELECT COUNT(*) FROM flame_supporters) +
          COALESCE((SELECT SUM(amount) FROM flame_count_adjustments), 0) AS count
      `)
      .first();
    const count = Number(row?.count || 0);
    const headers = setCookie
      ? { 'Set-Cookie': deviceCookie(FLAME_COOKIE_NAME, deviceId) }
      : {};

    return jsonResponse({ count, hasSupported }, 200, headers);
  } catch {
    return jsonResponse({ error: 'Unable to read or update flame count.' }, 500);
  }
}

async function handleVisitors(request, env) {
  if (!env.DB) return jsonResponse({ error: 'D1 database is not configured.' }, 503);
  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, { Allow: 'GET' });
  }

  let deviceId = getDeviceId(request, VISITOR_COOKIE_NAME);
  const setCookie = !deviceId;
  if (!deviceId) deviceId = crypto.randomUUID();

  try {
    await env.DB
      .prepare('INSERT OR IGNORE INTO visitors (device_id) VALUES (?)')
      .bind(deviceId)
      .run();

    const row = await env.DB
      .prepare('SELECT COUNT(*) AS count FROM visitors')
      .first();
    const count = Number(row?.count || 0);
    const headers = setCookie
      ? { 'Set-Cookie': deviceCookie(VISITOR_COOKIE_NAME, deviceId) }
      : {};

    return jsonResponse({ count }, 200, headers);
  } catch {
    return jsonResponse({ error: 'Unable to read visitor count.' }, 500);
  }
}

export default {
  async fetch(request, env) {
    const pathname = new URL(request.url).pathname;
    if (pathname === '/api/flames') return handleFlames(request, env);
    if (pathname === '/api/visitors') return handleVisitors(request, env);
    return env.ASSETS.fetch(request);
  },
};

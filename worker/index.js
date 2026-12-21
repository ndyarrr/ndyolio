const FLAME_COOKIE_NAME = 'flame_device';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const CONTACT_TOPICS = new Set(['Say Hi', 'Collab', 'Project', 'Hire Me']);
const CONTACT_RATE_LIMIT = 5;
const CONTACT_RATE_WINDOW_SECONDS = 10 * 60;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

  try {
    // Every page open/refresh increments the total visitor counter.
    const row = await env.DB
      .prepare(`
        INSERT INTO site_counters (name, count) VALUES ('visitors', 1)
        ON CONFLICT(name) DO UPDATE SET count = count + 1
        RETURNING count
      `)
      .first();
    const count = Number(row?.count || 0);

    return jsonResponse({ count });
  } catch {
    return jsonResponse({ error: 'Unable to read visitor count.' }, 500);
  }
}

async function getContactRateKey(request) {
  const forwarded = request.headers.get('X-Forwarded-For');
  const ip = request.headers.get('CF-Connecting-IP')
    || forwarded?.split(',')[0]?.trim()
    || 'unknown';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function parseContactPayload(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { error: 'Invalid request body.' };
  }

  const name = typeof data.name === 'string' ? data.name.trim() : '';
  const email = typeof data.email === 'string' ? data.email.trim() : '';
  const subject = typeof data.subject === 'string' ? data.subject : '';
  const message = typeof data.message === 'string' ? data.message.trim() : '';

  if (!name || name.length > 100) return { error: 'Please enter a valid name.' };
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (!CONTACT_TOPICS.has(subject)) return { error: 'Please choose a valid topic.' };
  if (!message || message.length > 5000) return { error: 'Message must be between 1 and 5000 characters.' };

  return { value: { name, email, subject, message } };
}

async function handleContact(request, env) {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, { Allow: 'POST' });
  }
  if (!env.DB) return jsonResponse({ error: 'D1 database is not configured.' }, 503);
  if (!env.RESEND_API_KEY) {
    return jsonResponse({ error: 'Email service is not configured yet.' }, 503);
  }

  let data;
  try {
    const raw = await request.text();
    if (raw.length > 16000) {
      return jsonResponse({ error: 'Request body is too large.' }, 413);
    }
    data = JSON.parse(raw);
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  // Silently accept honeypot submissions so bots do not retry.
  if (data && typeof data === 'object' && typeof data.website === 'string' && data.website.trim()) {
    return jsonResponse({ ok: true });
  }

  const parsed = parseContactPayload(data);
  if (parsed.error) return jsonResponse({ error: parsed.error }, 400);
  const { name, email, subject, message } = parsed.value;

  try {
    const rateKey = await getContactRateKey(request);
    const now = Math.floor(Date.now() / 1000);
    const windowStart = now - (now % CONTACT_RATE_WINDOW_SECONDS);
    const rate = await env.DB
      .prepare(`
        INSERT INTO contact_rate_limits (rate_key, window_start, count)
        VALUES (?, ?, 1)
        ON CONFLICT(rate_key) DO UPDATE SET
          count = CASE WHEN window_start = excluded.window_start THEN count + 1 ELSE 1 END,
          window_start = excluded.window_start
        RETURNING count
      `)
      .bind(rateKey, windowStart)
      .first();

    if (Number(rate?.count || 0) > CONTACT_RATE_LIMIT) {
      return jsonResponse({ error: 'Too many messages. Please try again later.' }, 429);
    }

    const safeName = name.replace(/[\r\n]+/g, ' ');
    const from = env.CONTACT_FROM_EMAIL || 'Portfolio Contact <onboarding@resend.dev>';
    const to = env.CONTACT_TO_EMAIL || 'itzfanzzzzz@gmail.com';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: email,
        subject: `[Portfolio] ${subject} from ${safeName}`,
        text: [
          `Name: ${name}`,
          `Email: ${email}`,
          `Topic: ${subject}`,
          '',
          message,
        ].join('\n'),
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error('Resend error', response.status, detail.slice(0, 500));
      return jsonResponse({ error: 'Unable to send message right now. Please try again later.' }, 502);
    }

    return jsonResponse({ ok: true });
  } catch (error) {
    console.error('Contact form error', error);
    return jsonResponse({ error: 'Unable to send message right now. Please try again later.' }, 500);
  }
}

export default {
  async fetch(request, env) {
    const pathname = new URL(request.url).pathname;
    if (pathname === '/api/flames') return handleFlames(request, env);
    if (pathname === '/api/visitors') return handleVisitors(request, env);
    if (pathname === '/api/contact') return handleContact(request, env);
    return env.ASSETS.fetch(request);
  },
};

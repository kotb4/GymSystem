'use strict';

const http = require('node:http');
const log = require('./log');
const wa = require('./wa-session');
const { send } = require('./wa-send');

const MAX_BODY = 8 * 1024 * 1024;

/**
 * Origin restriction (the gateway has no auth token of its own): the SPA
 * (http://127.0.0.1:8890, or a localhost dev server) calls this loopback
 * gateway directly, and the main server calls it server-to-server (no Origin
 * header). A foreign website in the user's browser must NOT be able to drive
 * /send, /pair, /disconnect or /shutdown, so:
 *   - an Origin header, when present, must be a loopback origin, else 403
 *     (this also blocks "simple" cross-site POSTs that skip preflight, and
 *     sandboxed-iframe requests, whose Origin is the string "null");
 *   - CORS grants reflect that loopback origin only — never '*';
 *   - no-Origin requests are the trusted local server/probe path and pass,
 *     except cross-site subresource triggers (Sec-Fetch-Site: cross-site
 *     with no Origin, e.g. an <img> pointed at /pair).
 * Residual trust boundary: local processes on this machine can still call
 * the gateway (it binds 127.0.0.1); a shared local token would be needed to
 * close that, and no such mechanism exists yet.
 */
function isLoopbackOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false;
  let url;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return (
    host === '127.0.0.1' ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === '::1'
  );
}

/** True when the request may proceed; sends the 403 itself when it may not. */
function isAllowedRequest(req, res) {
  const origin = req.headers.origin;
  if (origin !== undefined) {
    if (isLoopbackOrigin(origin)) return true;
  } else if (req.headers['sec-fetch-site'] !== 'cross-site') {
    return true;
  }
  const body = JSON.stringify({ ok: false, error: 'forbidden origin' });
  res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
  return false;
}

function corsHeaders(req) {
  const origin = req && req.headers ? req.headers.origin : undefined;
  return isLoopbackOrigin(origin)
    ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' }
    : {};
}

function json(req, res, code, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    ...corsHeaders(req),
  });
  res.end(body);
}

function isPreflight(req, res) {
  if (req.method !== 'OPTIONS') return false;
  res.writeHead(204, {
    ...corsHeaders(req),
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end();
  return true;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function handle(req, res) {
  const url = req.url || '/';
  const path = url.split('?')[0];
  if (!isAllowedRequest(req, res)) return;
  if (isPreflight(req, res)) return;
  const started = Date.now();
  let status = 200;

  try {
    if (req.method === 'GET' && path === '/health') {
      // Cheap, launch-free probe: /pair is the only endpoint that starts the
      // in-gateway browser, so health polling can never time out behind it.
      const status = await wa.healthStatus();
      return json(req, res, 200, {
        ok: true,
        service: 'whatsapp-gateway',
        engineReady: wa.engineReady(),
        browserReady: status.browserReady,
        paired: status.paired,
        sessionDir: waSessionDir(),
      });
    }

    if (req.method === 'POST' && path === '/pair') {
      if (await wa.isPaired()) {
        wa.ensureBrowser().catch(() => {});
        return json(req, res, 200, { ok: true, paired: true });
      }
      const launched = await wa.ensureBrowser();
      if (!launched.ok) {
        const msg = launched.error && /engine not installed/i.test(launched.error)
          ? 'engine not installed'
          : 'browser unavailable';
        return json(req, res, 503, { ok: false, error: msg });
      }
      if (await wa.isPaired()) {
        return json(req, res, 200, { ok: true, paired: true });
      }
      const qr = await wa.readQr();
      return json(req, res, 200, {
        ok: true,
        paired: false,
        qrPngBase64: qr ? qr.pngBase64 : null,
        hint: 'scan with WhatsApp > Linked devices',
      });
    }

    if (req.method === 'POST' && path === '/send') {
      const raw = await readBody(req);
      let body;
      try {
        body = JSON.parse(raw || '{}');
      } catch {
        return json(req, res, 400, { ok: false, error: 'invalid JSON body' });
      }
      if (!body.phone) return json(req, res, 400, { ok: false, error: 'missing phone' });
      const result = await send(body.phone, body.message || '', body.media || null);
      status = result.ok ? 200 : 502;
      return json(req, res, status, result.ok ? { ok: true } : { ok: false, error: result.error });
    }

    if (req.method === 'GET' && path === '/pair') {
      if (await wa.isPaired()) {
        wa.ensureBrowser().catch(() => {});
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end('<!doctype html><html dir="rtl"><meta charset="utf-8"><body style="font-family:sans-serif"><h2>الجهاز مرتبط بنجاح ✅</h2></body></html>');
      }
      const { ok } = await wa.ensureBrowser();
      if (ok && (await wa.isPaired())) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end('<!doctype html><html dir="rtl"><meta charset="utf-8"><body style="font-family:sans-serif"><h2>الجهاز مرتبط بنجاح ✅</h2></body></html>');
      }
      if (ok) {
        const qr = await wa.readQr();
        const html = qr
          ? `<img src="data:image/png;base64,${qr.pngBase64}" alt="pairing qr" style="width:256px;height:256px;image-rendering:pixelated"/>
             <p>افتح واتساب على جوالك > الأجهزة المرتبطة > ربط جهاز.</p>`
          : '<p>لا يوجد QR بعد — أعد تحميل الصفحة.</p>';
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(`<!doctype html><html dir="rtl"><meta charset="utf-8"><body style="font-family:sans-serif">${html}</body></html>`);
      }
      return json(req, res, 503, { ok: false, error: 'browser unavailable' });
    }

    if (req.method === 'GET' && path === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end('<!doctype html><html dir="rtl"><meta charset="utf-8"><body style="font-family:sans-serif"><h2>واتساب جيت وي</h2><p>بوابة محلية على 127.0.0.1:8891 للطبقة الخلفية فقط.</p></body></html>');
    }

    if (req.method === 'POST' && (path === '/disconnect' || path === '/logout' || path === '/unpair')) {
      const result = await wa.disconnect();
      return json(req, res, 200, { ok: true, disconnected: true });
    }

    if (req.method === 'POST' && path === '/shutdown') {
      json(req, res, 200, { ok: true, shuttingDown: true });
      setTimeout(async () => {
        try { await wa.close(); } catch {}
        process.exit(0);
      }, 100);
      return;
    }

    return json(req, res, 404, { ok: false, error: 'not found' });
  } catch (err) {
    log.error(`request ${req.method} ${path} failed: ${err.message}`);
    return json(req, res, 500, { ok: false, error: err.message });
  } finally {
    log.debug(`${req.method} ${path} -> ${status} (${Date.now() - started}ms)`);
  }
}

function waSessionDir() {
  // eslint-disable-next-line global-require
  return require('./config').config().sessionDir;
}

function createServer(port, host) {
  const server = http.createServer(handle);
  server.on('clientError', (_err, socket) => {
    try {
      socket.destroy();
    } catch {
      /* ignore */
    }
  });
  server.listen(port, host);
  return server;
}

module.exports = { createServer, isLoopbackOrigin };
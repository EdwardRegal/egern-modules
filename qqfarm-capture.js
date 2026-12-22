// QQ 经典农场 Code 抓取 - Egern 模块脚本
// 仅读取网关握手 URL 中的参数，不修改、不拦截请求。

const GATEWAY_HOST_RE = /(?:^|\/\/)gate-obt\.nqf\.qq\.com(?:[:/]|$)/i;
const GATEWAY_PATH_RE = /\/prod\/ws(?:\?|#|$)/i;
const STORAGE_KEY = 'qqfarm_capture_last';
const DEDUPE_MS = 15000;
const NOISE_CODE_RE = /^(?:0|1|true|false|null|undefined)$/i;

function safeDecode(value) {
  try {
    return decodeURIComponent(String(value).replace(/\+/g, ' '));
  } catch (e) {
    return String(value);
  }
}

function parseQuery(url) {
  const params = {};
  const text = String(url || '');
  const start = text.indexOf('?');
  if (start < 0) return params;

  const end = text.indexOf('#', start);
  const query = end >= 0 ? text.slice(start + 1, end) : text.slice(start + 1);
  for (const part of query.split('&')) {
    if (!part) continue;
    const eq = part.indexOf('=');
    const rawKey = eq >= 0 ? part.slice(0, eq) : part;
    const rawValue = eq >= 0 ? part.slice(eq + 1) : '';
    const key = safeDecode(rawKey);
    if (!key || Object.prototype.hasOwnProperty.call(params, key)) continue;
    params[key] = safeDecode(rawValue);
  }
  return params;
}

function isValidCode(code) {
  if (typeof code !== 'string') return false;
  const value = code.trim();
  if (value.length < 4 || value.length > 4096) return false;
  if (NOISE_CODE_RE.test(value)) return false;
  return true;
}

function readLast(ctx) {
  try {
    if (ctx && ctx.storage && typeof ctx.storage.getJSON === 'function') {
      return ctx.storage.getJSON(STORAGE_KEY);
    }
    if (ctx && ctx.storage && typeof ctx.storage.get === 'function') {
      const raw = ctx.storage.get(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    }
  } catch (e) {
    return null;
  }
  return null;
}

function saveLast(ctx, value) {
  try {
    if (ctx && ctx.storage && typeof ctx.storage.setJSON === 'function') {
      ctx.storage.setJSON(STORAGE_KEY, value);
    } else if (ctx && ctx.storage && typeof ctx.storage.set === 'function') {
      ctx.storage.set(STORAGE_KEY, JSON.stringify(value));
    }
  } catch (e) {
    // 存储失败不能影响通知与复制。
  }
}

export default async function (ctx) {
  try {
    const url = ctx && ctx.request && ctx.request.url ? String(ctx.request.url) : '';
    try {
      console.log('[qqfarm-capture] invoked, path=' + (url.split('?')[0] || ''));
    } catch (e) {
      // 忽略日志异常。
    }
    if (!GATEWAY_HOST_RE.test(url) && !GATEWAY_PATH_RE.test(url)) return;

    const params = parseQuery(url);
    const code = (params.code || params.Code || '').trim();

    try {
      console.log('[qqfarm-capture] matched gateway request, hasCode=' + Boolean(code));
    } catch (e) {
      // 忽略日志异常。
    }

    if (!isValidCode(code)) return;

    const now = Date.now();
    const last = readLast(ctx);
    if (last && last.code === code && now - Number(last.at || 0) < DEDUPE_MS) {
      return;
    }

    const platform = (params.platform || 'qq').trim();
    const clientVersion = (params.ver || '').trim();
    const openId = (params.openID || params.openid || '').trim();

    if (platform && platform !== 'qq') return;

    saveLast(ctx, {
      code: code,
      platform: platform || 'qq',
      clientVersion: clientVersion,
      openId: openId,
      at: now,
    });

    try {
      ctx.notify({
        title: 'QQ 经典农场 Code 已捕获',
        subtitle: clientVersion ? `版本 ${clientVersion} · 点击通知复制 Code` : '点击通知复制 Code',
        body: code,
        sound: true,
        duration: 10,
        action: {
          type: 'clipboard',
          text: code,
        },
      });
    } catch (e) {
      // 某些版本不支持 notification action，退回到普通通知。
      try {
        ctx.notify({
          title: 'QQ 经典农场 Code 已捕获',
          body: code,
          sound: true,
        });
      } catch (err) {
        // 通知失败也不能影响游戏连接。
      }
    }
  } catch (e) {
    // 抓取失败不能影响游戏正常连接。
  }
}

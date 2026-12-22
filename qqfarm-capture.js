// QQ 经典农场 Code 抓取 - Egern 模块脚本
// 仅读取网关握手 URL 中的参数，不修改、不拦截请求。

const GATEWAY_HOST_RE = /^(?:(?:https?|wss?):\/\/)?gate-obt\.nqf\.qq\.com(?:[:/]|$)/i;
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

export default async function (ctx) {
  try {
    const url = ctx && ctx.request && ctx.request.url ? String(ctx.request.url) : '';
    if (!GATEWAY_HOST_RE.test(url)) return;

    const params = parseQuery(url);
    const code = (params.code || params.Code || '').trim();
    if (!isValidCode(code)) return;

    const now = Date.now();
    let last = null;
    try {
      last = ctx.storage.getJSON(STORAGE_KEY);
    } catch (e) {
      last = null;
    }
    if (last && last.code === code && now - Number(last.at || 0) < DEDUPE_MS) {
      return;
    }

    const platform = (params.platform || 'qq').trim();
    const clientVersion = (params.ver || '').trim();
    const openId = (params.openID || params.openid || '').trim();

    if (platform && platform !== 'qq') return;

    ctx.storage.setJSON(STORAGE_KEY, {
      code: code,
      platform: platform || 'qq',
      clientVersion: clientVersion,
      openId: openId,
      at: now,
    });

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
    // 抓取失败不能影响游戏正常连接。
  }
}

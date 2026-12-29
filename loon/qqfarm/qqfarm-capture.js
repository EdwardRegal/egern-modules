// QQ 经典农场 Code 抓取 - Loon 插件脚本
// 仅读取网关握手 URL 中的参数，不修改、不拦截请求。
// 由 Egern 版 qqfarm-capture.js 转换，解析与去重逻辑保持一致，仅替换运行时 API：
// ctx.request.url -> $request.url，ctx.storage -> $persistentStore，
// ctx.notify 的 clipboard action -> $notification.post 的 attach.clipboard，
// 返回 -> $done({})。Egern 通知的 sound/duration 在 Loon 无对应项。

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


function readLast() {
  try {
    var raw = $persistentStore.read(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function saveLast(value) {
  try {
    $persistentStore.write(JSON.stringify(value), STORAGE_KEY);
  } catch (e) {
    // 存储失败不能影响通知与复制。
  }
}

(function () {
  try {
    var url = $request && $request.url ? String($request.url) : '';
    try {
      console.log('[qqfarm-capture] invoked, path=' + (url.split('?')[0] || ''));
    } catch (e) {
      // 忽略日志异常。
    }
    if (!GATEWAY_HOST_RE.test(url) && !GATEWAY_PATH_RE.test(url)) {
      $done({});
      return;
    }

    var params = parseQuery(url);
    var code = (params.code || params.Code || '').trim();

    try {
      console.log('[qqfarm-capture] matched gateway request, hasCode=' + Boolean(code));
    } catch (e) {
      // 忽略日志异常。
    }

    if (!isValidCode(code)) {
      $done({});
      return;
    }

    var now = Date.now();
    var last = readLast();
    if (last && last.code === code && now - Number(last.at || 0) < DEDUPE_MS) {
      $done({});
      return;
    }

    var platform = (params.platform || 'qq').trim();
    var clientVersion = (params.ver || '').trim();
    var openId = (params.openID || params.openid || '').trim();

    if (platform && platform !== 'qq') {
      $done({});
      return;
    }

    saveLast({
      code: code,
      platform: platform || 'qq',
      clientVersion: clientVersion,
      openId: openId,
      at: now,
    });

    $notification.post(
      'QQ 经典农场 Code 已捕获',
      clientVersion ? '版本 ' + clientVersion + ' · 点击通知复制 Code' : '点击通知复制 Code',
      code,
      { clipboard: code }
    );
  } catch (e) {
    // 抓取失败不能影响游戏正常连接。
  }
  $done({});
})();

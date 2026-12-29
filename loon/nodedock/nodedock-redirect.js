/**
 * NodeSeek → NodeDock 跳转（Loon）
 *
 * 由 Egern 版 nodedock-redirect.js 转换，判断逻辑保持一致，仅替换运行时 API：
 * ctx.request        -> $request（headers 为普通对象，键名大小写不敏感读取）
 * ctx.respond({...}) -> $done({ response: {...} })
 * 放行               -> $done({})
 */

(function () {
  function getHeader(headers, name) {
    if (!headers) return null;
    var lower = name.toLowerCase();
    for (var k in headers) {
      if (Object.prototype.hasOwnProperty.call(headers, k) && k.toLowerCase() === lower) {
        return String(headers[k]);
      }
    }
    return null;
  }

  var method = $request.method;
  var url = $request.url;
  var headers = $request.headers || {};
  if (
    method !== "GET" ||
    getHeader(headers, "Sec-Fetch-Mode") !== "navigate" ||
    getHeader(headers, "Sec-Fetch-Dest") !== "document"
  ) {
    $done({});
    return;
  }

  // 只跳转 Safari 里点开的链接。NodeDock App 自己的请求（原生请求或内置
  // WebView）UA 里没有 Safari/ 标记，一律放行，否则 App 内加载帖子页会被
  // 重定向回 nodedock:// 深链，回复等操作随之失败。
  var ua = getHeader(headers, "User-Agent") || "";
  if (ua.indexOf("Safari/") === -1) {
    $done({});
    return;
  }

  // 客户端内置 WebView 加载网页时放行，避免死循环。
  var referer = getHeader(headers, "Referer");
  if (
    /^https:\/\/www\.nodeseek\.com\/?$/.test(referer || "") &&
    getHeader(headers, "Accept") === "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
  ) {
    $done({});
    return;
  }

  // NodeDock 只支持帖子跳转，个人空间（space/）没有对应深链，直接放过。
  var match = /^https?:\/\/(?:www\.)?nodeseek\.com\/post-([1-9][0-9]*)(?:-([1-9][0-9]*))?\/?(?:\?([^#]*))?$/.exec(url);
  if (!match) {
    $done({});
    return;
  }

  var topicId = match[1];
  var pageStr = match[2];
  var query = match[3] || "";

  // 优先用显式 floor 参数；只有页码时按每页 10 条换算成起始楼层。
  var floor;
  var floorMatch = /(?:^|&)floor=([0-9]+)(?:&|$)/.exec(query);
  if (floorMatch) {
    floor = Number(floorMatch[1]);
  } else if (pageStr && Number(pageStr) > 1) {
    floor = (Number(pageStr) - 1) * 10 + 1;
  }

  var location = "nodedock://topic/" + topicId;
  if (floor && floor > 0) location += "?floor=" + floor;

  $done({
    response: {
      status: 302,
      headers: { Location: location, "Cache-Control": "no-store" },
      body: "",
    },
  });
})();

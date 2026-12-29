/**
 * NodeSeek · Cookie 抓取（Loon）
 *
 * 抓取：用 Safari 打开 nodeseek.com 任意页面，自动保存 pjwt 登录凭证
 * 由 Egern 版 nodeseek-cookie.js 转换，逻辑保持一致，仅替换运行时 API：
 * ctx.request.headers -> $request.headers（普通对象，键名大小写不敏感读取）
 * ctx.storage         -> $persistentStore
 * ctx.notify          -> $notification.post
 * 返回                -> $done({})
 *
 * 原脚本：MaYIHEI <https://github.com/MaYIHEI/paperclip>
 * 适配：EdwardRegal
 */

(function () {
  var CK_KEY = "nodeseek_cookie";
  var UA_KEY = "nodeseek_ua";

  function getHeader(headers, name) {
    if (!headers) return "";
    var lower = name.toLowerCase();
    for (var k in headers) {
      if (Object.prototype.hasOwnProperty.call(headers, k) && k.toLowerCase() === lower) {
        return String(headers[k] || "");
      }
    }
    return "";
  }

  var headers = ($request && $request.headers) || {};
  var cookie = getHeader(headers, "cookie").trim();
  if (cookie.indexOf("pjwt") === -1) {
    $done({});
    return;
  }

  var ua = getHeader(headers, "user-agent").trim();
  var old = $persistentStore.read(CK_KEY) || "";
  var oldPjwt = (old.match(/pjwt=([^;]+)/) || [])[1] || "";
  var newPjwt = (cookie.match(/pjwt=([^;]+)/) || [])[1] || "";

  // 签到请求要和浏览器用同一个 UA + Cookie，有变化就跟随保存
  if (ua && ua !== $persistentStore.read(UA_KEY)) $persistentStore.write(ua, UA_KEY);
  if (cookie !== old) $persistentStore.write(cookie, CK_KEY);

  // pjwt 未变则静默，避免每次刷页都弹通知
  if (oldPjwt === newPjwt) {
    $done({});
    return;
  }

  $persistentStore.write(undefined, "nodeseek_status"); // 新 Cookie 待签到验证，先撤掉旧的体检结果
  $persistentStore.write(String(Date.now()), "nodeseek_ck"); // Cookie 抓取时间（变了才记）
  $notification.post("NodeSeek", "", "✅ NodeSeek Cookie 获取成功");
  $done({});
})();

/**
 * NodeSeek · 每日签到（Loon）
 *
 * 抓取：用 Safari 打开 nodeseek.com 任意页面（触发 Cookie 抓取脚本）
 * 签到：cron 定时自动签到，随机签到开关在插件参数里（random）
 *
 * 由 Egern 版 nodeseek-checkin.js 转换，签到与状态记录逻辑保持一致，
 * 仅替换运行时 API：
 * ctx.storage   -> $persistentStore（setJSON 改为 write(JSON.stringify(...))）
 * ctx.http.post -> $httpClient.post（回调式，timeout 单位毫秒）
 * ctx.notify    -> $notification.post（openUrl 放在 attach 对象里）
 * 返回          -> $done()
 *
 * 原脚本：MaYIHEI <https://github.com/MaYIHEI/paperclip>
 * 适配：EdwardRegal
 */

(function () {
  var SCRIPT_VERSION = "2026-12-30.loon.r1";
  var UA_FALLBACK =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";

  var get = function (k) {
    return $persistentStore.read(k);
  };
  var set = function (k, v) {
    return $persistentStore.write(v, k);
  };
  var run = Date.now();
  var finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    $done();
  }

  console.log("[INFO] 脚本版本 " + SCRIPT_VERSION);

  var cookie = get("nodeseek_cookie") || "";
  if (cookie.indexOf("pjwt=") === -1) {
    saveStatus("none", "未抓取 Cookie");
    notify("NodeSeek", "🚫 缺少 Cookie", "请先用浏览器打开 nodeseek.com 并登录");
    finish();
    return;
  }

  // 随机签到：优先读插件参数 random，兼容旧的存储键 nodeseek_random
  var random =
    typeof $argument !== "undefined" && $argument && typeof $argument === "object"
      ? $argument.random === true
      : get("nodeseek_random") === "true";
  var url = "https://www.nodeseek.com/api/attendance?random=" + random;

  $httpClient.post(
    {
      url: url,
      headers: {
        Cookie: cookie,
        "User-Agent": get("nodeseek_ua") || UA_FALLBACK,
        "Content-Type": "text/plain;charset=UTF-8",
        Accept: "*/*",
        "Accept-Language": "zh-CN,zh-Hans;q=0.9",
        Origin: "https://www.nodeseek.com",
        Referer: "https://www.nodeseek.com/board",
        "Sec-Fetch-Site": "same-origin",
        "Sec-Fetch-Mode": "cors",
        "Sec-Fetch-Dest": "empty",
      },
      body: "",
      timeout: 30000,
      "auto-cookie": false,
    },
    function (error, response, data) {
      if (error) {
        console.log("[INFO] 网络错误 " + error);
        saveStatus("fail", "网络错误");
        notify("NodeSeek", "❌ 网络错误", String(error));
        finish();
        return;
      }

      var status = response.status;
      var h = response.headers || {};
      var cfRay = "";
      for (var k in h) {
        if (Object.prototype.hasOwnProperty.call(h, k) && k.toLowerCase() === "cf-ray") {
          cfRay = h[k];
          break;
        }
      }
      data = data == null ? "" : String(data);
      console.log(
        "[INFO] status=" + status + " cf-ray=" + cfRay + " body=" + data.slice(0, 200)
      );

      var res;
      try {
        res = JSON.parse(data);
      } catch (_) {
        var cf = /Just a moment|challenge-platform/.test(data || "");
        saveStatus("fail", cf ? "被 Cloudflare 验证拦截" : "响应异常 " + status);
        notify(
          "NodeSeek",
          cf ? "❌ 被 Cloudflare 验证拦截" : "❌ 响应异常",
          cf
            ? "请求在到达 NodeSeek 之前被 Cloudflare 拦下，和 Cookie 无关，重新抓取没有用"
            : "status=" + status
        );
        finish();
        return;
      }

      var msg = res.message || "";
      if (res.success === true) {
        saveStatus("ok", msg || "签到成功", res.current != null ? "鸡腿 " + res.current : undefined);
        notify(
          "NodeSeek",
          "✅ 签到成功",
          msg + (res.current != null ? "\n当前鸡腿 " + res.current : "")
        );
      } else if (/已.*签到|重复/.test(msg)) {
        saveStatus("ok", "今日已签到");
        notify("NodeSeek", "ℹ️ 今日已签到", msg);
      } else {
        var relogin = /登录|login/i.test(msg);
        saveStatus(relogin ? "cookie" : "fail", msg || "签到失败");
        notify("NodeSeek", "❌ 签到失败", msg || "status=" + status);
      }
      finish();
    }
  );

  function notify(t, s, b) {
    var text = [s, b].filter(Boolean).join("\n");
    set("nodeseek_detail", JSON.stringify({ t: Date.now(), r: run, text: text }));
    $notification.post(t, s, b, { openUrl: "https://www.nodeseek.com" });
  }

  // 记录本次结果，供「签到汇总」使用：ok 正常 / cookie 需重新抓取 / fail 其他失败 / none 未使用
  function saveStatus(s, msg, asset) {
    msg = String(msg).slice(0, 100);
    // 服务器明确提示登录过期的失败，按需要重新抓取处理
    if (
      s === "fail" &&
      /过期|重新登录|未登录|请登录|登录失效|登录已失效|token\s*(失效|过期|无效)|not\s*login/i.test(msg)
    ) {
      s = "cookie";
    }
    // 同一天已有带奖励的成功记录时，再次运行得到的「今日已签」不覆盖它的奖励文字，只合并本次的资产等信息
    var keep = null;
    if (s === "ok" && /^今日已/.test(msg)) {
      var day = function (t) {
        return new Date(t + 8 * 3600 * 1000).toISOString().slice(0, 10);
      };
      var old = null;
      try {
        old = JSON.parse(get("nodeseek_status") || "null");
      } catch (e) {}
      if (old && old.s === "ok" && !/^今日已/.test(old.msg) && day(old.t) === day(Date.now())) {
        keep = old;
      }
    }
    var rec = keep ? keepReward(keep, { s: s, msg: msg, asset: asset }) : { s: s, msg: msg, asset: asset };
    checkinReport("nodeseek_status", rec, {
      name: "NodeSeek",
      author: "MaYIHEI",
      run: "http://1.1.1.1/checkin/nodeseek",
      open: "https://www.nodeseek.com",
    });
  }

  // 保留当天带奖励的旧记录（状态、奖励文字、时间），合并本次拿到的资产、过期时间等；本次没有的沿用旧值
  function keepReward(old, rec) {
    var out = { s: old.s, msg: old.msg, t: old.t, asset: old.asset, exp: old.exp };
    for (var k in rec) {
      if (rec[k] !== undefined && k !== "s" && k !== "msg") out[k] = rec[k];
    }
    return out;
  }

  // 签到状态协议 v1：写本次结果，并把自己登记进公共索引 checkin_registry
  function checkinReport(key, rec, info) {
    var read = function (k) {
      return get(k);
    };
    var write = function (k, v) {
      return set(k, v);
    };
    var registry = function () {
      try {
        return JSON.parse(read("checkin_registry") || "{}") || {};
      } catch (e) {
        return {};
      }
    };
    var record = { v: 1, t: Date.now(), name: info.name, author: info.author };
    for (var k in rec) record[k] = rec[k];
    write(key, JSON.stringify(record));
    var reg = registry();
    if (JSON.stringify(reg[key]) === JSON.stringify(info)) return;
    reg[key] = info;
    write("checkin_registry", JSON.stringify(reg));
    if (!registry()[key]) console.log("[checkin] " + key + " 登记没写上，下次运行再补");
  }
})();

/**
 * NodeSeek · 每日签到（Egern）
 *
 * 抓取：用 Safari 打开 nodeseek.com 任意页面（触发 Cookie 抓取脚本）
 * 签到：cron 定时自动签到
 *
 * 原脚本：MaYIHEI <https://github.com/MaYIHEI/paperclip>
 * 适配：EdwardRegal
 */

const SCRIPT_VERSION = "2026-12-25.r1";
const UA_FALLBACK =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";

export default async function (ctx) {
  const get = (k) => ctx.storage.get(k);
  const set = (k, v) => ctx.storage.set(k, v);
  const run = Date.now();

  console.log("[INFO] 脚本版本 " + SCRIPT_VERSION);

  const cookie = get("nodeseek_cookie") || "";
  if (!cookie.includes("pjwt=")) {
    saveStatus("none", "未抓取 Cookie");
    notify("NodeSeek", "🚫 缺少 Cookie", "请先用浏览器打开 nodeseek.com 并登录");
    return;
  }

  const random = get("nodeseek_random") === "true";
  const url = "https://www.nodeseek.com/api/attendance?random=" + random;

  let resp;
  try {
    resp = await ctx.http.post(url, {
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
    });
  } catch (e) {
    console.log("[INFO] 网络错误 " + e);
    saveStatus("fail", "网络错误");
    notify("NodeSeek", "❌ 网络错误", String(e));
    return;
  }

  const status = resp.status;
  const h = resp.headers;
  let data = "";
  try {
    data = await resp.text();
  } catch (e) {}
  console.log(
    "[INFO] status=" +
      status +
      " cf-ray=" +
      (h.get("cf-ray") || "") +
      " body=" +
      String(data).slice(0, 200)
  );

  let res;
  try {
    res = JSON.parse(data);
  } catch (_) {
    const cf = /Just a moment|challenge-platform/.test(data || "");
    saveStatus("fail", cf ? "被 Cloudflare 验证拦截" : "响应异常 " + status);
    notify(
      "NodeSeek",
      cf ? "❌ 被 Cloudflare 验证拦截" : "❌ 响应异常",
      cf
        ? "请求在到达 NodeSeek 之前被 Cloudflare 拦下，和 Cookie 无关，重新抓取没有用"
        : "status=" + status
    );
    return;
  }

  const msg = res.message || "";
  if (res.success === true) {
    saveStatus("ok", msg || "签到成功", res.current != null ? `鸡腿 ${res.current}` : undefined);
    notify(
      "NodeSeek",
      "✅ 签到成功",
      msg + (res.current != null ? "\n当前鸡腿 " + res.current : "")
    );
  } else if (/已.*签到|重复/.test(msg)) {
    saveStatus("ok", "今日已签到");
    notify("NodeSeek", "ℹ️ 今日已签到", msg);
  } else {
    const relogin = /登录|login/i.test(msg);
    saveStatus(relogin ? "cookie" : "fail", msg || "签到失败");
    notify("NodeSeek", "❌ 签到失败", msg || "status=" + status);
  }

  function notify(t, s, b) {
    const text = [s, b].filter(Boolean).join("\n");
    ctx.storage.setJSON("nodeseek_detail", { t: Date.now(), r: run, text });
    ctx.notify({
      title: t,
      subtitle: s,
      body: b,
      action: { type: "openUrl", url: "https://www.nodeseek.com" },
    });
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
    let keep = null;
    if (s === "ok" && /^今日已/.test(msg)) {
      const day = (t) => new Date(t + 8 * 3600 * 1000).toISOString().slice(0, 10);
      let old = null;
      try {
        old = JSON.parse(get("nodeseek_status") || "null");
      } catch (e) {}
      if (old && old.s === "ok" && !/^今日已/.test(old.msg) && day(old.t) === day(Date.now())) {
        keep = old;
      }
    }
    const rec = keep ? keepReward(keep, { s, msg, asset }) : { s, msg, asset };
    checkinReport(
      "nodeseek_status",
      rec,
      {
        name: "NodeSeek",
        author: "MaYIHEI",
        run: "http://1.1.1.1/checkin/nodeseek",
        open: "https://www.nodeseek.com",
      }
    );
  }

  // 保留当天带奖励的旧记录（状态、奖励文字、时间），合并本次拿到的资产、过期时间等；本次没有的沿用旧值
  function keepReward(old, rec) {
    const out = { s: old.s, msg: old.msg, t: old.t, asset: old.asset, exp: old.exp };
    for (const k in rec) {
      if (rec[k] !== undefined && k !== "s" && k !== "msg") out[k] = rec[k];
    }
    return out;
  }

  // 签到状态协议 v1：写本次结果，并把自己登记进公共索引 checkin_registry
  function checkinReport(key, rec, info) {
    const read = (k) => get(k);
    const write = (k, v) => set(k, v);
    const registry = () => {
      try {
        return JSON.parse(read("checkin_registry") || "{}") || {};
      } catch (e) {
        return {};
      }
    };
    write(
      key,
      JSON.stringify(Object.assign({ v: 1, t: Date.now(), name: info.name, author: info.author }, rec))
    );
    const reg = registry();
    if (JSON.stringify(reg[key]) === JSON.stringify(info)) return;
    reg[key] = info;
    write("checkin_registry", JSON.stringify(reg));
    if (!registry()[key]) console.log(`[checkin] ${key} 登记没写上，下次运行再补`);
  }
}

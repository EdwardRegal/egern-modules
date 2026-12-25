/**
 * NodeSeek · Cookie 抓取（Egern）
 *
 * 抓取：用 Safari 打开 nodeseek.com 任意页面，自动保存 pjwt 登录凭证
 *
 * 原脚本：MaYIHEI <https://github.com/MaYIHEI/paperclip>
 * 适配：EdwardRegal
 */

const CK_KEY = "nodeseek_cookie";
const UA_KEY = "nodeseek_ua";

export default async function (ctx) {
  const headers = ctx.request.headers;
  const cookie = (headers.get("cookie") || "").trim();
  if (!cookie.includes("pjwt")) return;

  const ua = (headers.get("user-agent") || "").trim();
  const old = ctx.storage.get(CK_KEY) || "";
  const oldPjwt = (old.match(/pjwt=([^;]+)/) || [])[1] || "";
  const newPjwt = (cookie.match(/pjwt=([^;]+)/) || [])[1] || "";

  // 签到请求要和浏览器用同一个 UA + Cookie，有变化就跟随保存
  if (ua && ua !== ctx.storage.get(UA_KEY)) ctx.storage.set(UA_KEY, ua);
  if (cookie !== old) ctx.storage.set(CK_KEY, cookie);

  // pjwt 未变则静默，避免每次刷页都弹通知
  if (oldPjwt === newPjwt) return;

  ctx.storage.set("nodeseek_status", ""); // 新 Cookie 待签到验证，先撤掉旧的体检结果
  ctx.storage.set("nodeseek_ck", String(Date.now())); // Cookie 抓取时间（变了才记）
  ctx.notify({
    title: "NodeSeek",
    body: "✅ NodeSeek Cookie 获取成功",
  });
}

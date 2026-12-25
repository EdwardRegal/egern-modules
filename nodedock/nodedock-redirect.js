export default function (ctx) {
  const { method, url, headers } = ctx.request;
  if (
    method !== "GET" ||
    headers.get("Sec-Fetch-Mode") !== "navigate" ||
    headers.get("Sec-Fetch-Dest") !== "document"
  ) {
    return;
  }

  // 客户端内置 WebView 加载网页时放行，避免死循环。
  const referer = headers.get("Referer");
  if (
    /^https:\/\/www\.nodeseek\.com\/?$/.test(referer || "") &&
    headers.get("Accept") === "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
  ) {
    return;
  }

  // NodeDock 只支持帖子跳转，个人空间（space/）没有对应深链，直接放过。
  const match = /^https?:\/\/(?:www\.)?nodeseek\.com\/post-([1-9][0-9]*)(?:-([1-9][0-9]*))?\/?(?:\?([^#]*))?$/.exec(url);
  if (!match) return;

  const [, topicId, pageStr, query = ""] = match;

  // 优先用显式 floor 参数；只有页码时按每页 10 条换算成起始楼层。
  let floor;
  const floorMatch = /(?:^|&)floor=([0-9]+)(?:&|$)/.exec(query);
  if (floorMatch) {
    floor = Number(floorMatch[1]);
  } else if (pageStr && Number(pageStr) > 1) {
    floor = (Number(pageStr) - 1) * 10 + 1;
  }

  let location = `nodedock://topic/${topicId}`;
  if (floor && floor > 0) location += `?floor=${floor}`;

  return ctx.respond({
    status: 302,
    headers: { Location: location, "Cache-Control": "no-store" },
    body: "",
  });
}

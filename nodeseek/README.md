# NodeSeek 签到（Egern 模块）

用 Safari 打开一次 nodeseek.com 自动保存登录 Cookie，之后每天 8:00 自动签到并通知结果。脚本移植自 [MaYIHEI/paperclip](https://github.com/MaYIHEI/paperclip)。

## 安装

1. 复制模块订阅地址：

   ```text
   https://raw.githubusercontent.com/EdwardRegal/egern-modules/main/nodeseek/nodeseek.yaml
   ```

2. 打开 Egern → **工具** → **模块** → 右上角 `+` → 粘贴上面的地址 → 保存。
3. 启用模块，并开启模块对应的 **MITM** 开关。
4. 在 Egern → **工具** → **证书** 中生成并安装证书，然后在系统「设置 → 通用 → 关于本机 → 证书信任设置」中开启对 Egern 根证书的完全信任。
5. 用 Safari 打开 `https://www.nodeseek.com/` 并保持登录状态。抓到 Cookie 后会弹出「NodeSeek Cookie 获取成功」通知。
6. 之后每天 8:00 自动签到，可在 Egern 的脚本页查看运行日志。

如果手机网络无法访问 `raw.githubusercontent.com`，可以改用 jsDelivr 镜像：

```text
https://cdn.jsdelivr.net/gh/EdwardRegal/egern-modules@main/nodeseek/nodeseek.yaml
```

## 说明

- 只监听 `www.nodeseek.com` 的 HTTPS 请求，Cookie 和 UA 只保存在本机 Egern 存储中，不会上传。
- Cookie 里的 `pjwt` 没变化时不会重复通知。
- 签到需要和浏览器相同的 UA，模块会自动保存抓 Cookie 时的 UA。
- 通知点开可直接跳到 NodeSeek 首页。
- 想开启随机签到（`random=true`），可在 Egern 存储里把 `nodeseek_random` 设为 `true`。

## 排查

1. 确认模块已启用、MITM 已开启、Egern 证书已完全信任。
2. 打开 Egern 的 HTTP 抓包，用 Safari 访问 nodeseek.com，确认能看到 `www.nodeseek.com` 的请求且「NodeSeek Cookie」脚本已运行。
3. 收不到通知时，检查 iOS「设置 → 通知 → Egern」是否允许通知。
4. 提示「缺少 Cookie」：先用 Safari 重新打开 nodeseek.com 并确认已登录。
5. 提示「被 Cloudflare 验证拦截」：与 Cookie 无关，稍后重试即可。

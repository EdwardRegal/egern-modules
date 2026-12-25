# NodeSeek → NodeDock（Egern 模块）

在 Telegram、Safari 等地方点开 NodeSeek 帖子链接（比如 `https://www.nodeseek.com/post-1038101-1`）时，直接在 **NodeDock**（NodeSeek 第三方 iOS 客户端）里打开这个帖子，不用停在网页上。

```
Telegram 点链接 → Safari 发起请求 → Egern 本地返回 302 → nodedock://topic/1038101 → NodeDock 打开帖子
```

## 安装

复制模块订阅地址：

```text
https://raw.githubusercontent.com/EdwardRegal/egern-modules/main/nodedock/nodedock-redirect.yaml
```

如果手机网络访问不了 `raw.githubusercontent.com`，改用 jsDelivr：

```text
https://cdn.jsdelivr.net/gh/EdwardRegal/egern-modules@main/nodedock/nodedock-redirect.yaml
```

1. 打开 Egern → **工具** → **模块** → 右上角 `+` → 粘贴上面的地址 → 保存。
2. 启用模块，并开启模块对应的 **MITM** 开关。
3. Egern → **工具** → **证书** → 生成并安装证书，然后到系统「设置 → 通用 → 关于本机 → 证书信任设置」里打开对 Egern 根证书的完全信任。
4. 确认模块里的 QUIC 拒绝规则已生效（模块已自带，无需手动加）。
5. 确认已安装 NodeDock，并且代理处于连接状态。
6. 在 Telegram、Discord 等 App 里点 NodeSeek 帖子链接，选「打开」。Safari 会弹出「在 "NodeDock" 中打开此页？」，点「打开」即可。

## 跳转规则

- 帖子链接 `https://www.nodeseek.com/post-<ID>` 或 `post-<ID>-<页码>` 会跳转到 `nodedock://topic/<ID>`。
- 带 `?floor=N` 时跳转到 `nodedock://topic/<ID>?floor=N`。
- 只带页码（如 `post-1146932-12`）时，按每页 10 条换算成起始楼层 `(页码 - 1) × 10 + 1`。
- 个人空间链接（`/space/...`）不跳转：NodeDock 的深链目前只支持帖子、搜索、发帖、稍后阅读，没有用户主页。

## 已知限制

- 只处理浏览器整页打开（`Sec-Fetch-Mode: navigate` 且 `Sec-Fetch-Dest: document`）的 GET 请求；接口请求、预加载、链接预览和 iframe 都不处理。
- 没装 NodeDock 时 iOS 会提示地址无效。
- 跳转时会先闪一下 Safari 并弹出系统确认框，这是 iOS 对网页跳转其他 App 的限制，模块和网页都绕不过去。
- 如果在 Safari 里打开过 NodeSeek，它注册的 Service Worker 可能改变请求头导致脚本不触发；重新点一次链接或清除该站点数据即可。
- MITM 只覆盖 `nodeseek.com` 和 `www.nodeseek.com`，QUIC 也只对 `nodeseek.com` 拒绝。

## 文件说明

| 文件 | 说明 |
| --- | --- |
| `nodedock-redirect.yaml` | Egern 模块配置（MITM 域名、QUIC 拒绝规则、脚本匹配规则） |
| `nodedock-redirect.js` | 302 跳转脚本 |

## 免责声明

本项目与 NodeSeek 官方及 NodeDock 作者均无关联，只在本机处理链接跳转，不收集任何数据。仅供学习与个人使用。

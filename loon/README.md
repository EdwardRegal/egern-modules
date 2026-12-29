# Loon 插件版

由本仓库的 Egern 模块转换而来，功能一一对应。需要 Loon 3.5.1 (983) 或更高（新版 Script 语法）。

| 插件 | 功能 | 安装地址（raw） | 目录 |
| --- | --- | --- | --- |
| NodeSeek 签到 | 用 Safari 打开 nodeseek.com 自动抓 Cookie，每天 8:00 签到并通知 | `https://raw.githubusercontent.com/EdwardRegal/egern-modules/main/loon/nodeseek/nodeseek.lpx` | [nodeseek/](nodeseek/) |
| NodeSeek → NodeDock | 点开 NodeSeek 帖子链接时直接在 NodeDock 中打开 | `https://raw.githubusercontent.com/EdwardRegal/egern-modules/main/loon/nodedock/nodedock.lpx` | [nodedock/](nodedock/) |
| QQ 经典农场 Code 抓取 | 抓取 QQ 经典农场登录网关链接中的 `code`，通知并一键复制 | `https://raw.githubusercontent.com/EdwardRegal/egern-modules/main/loon/qqfarm/qqfarm.lpx` | [qqfarm/](qqfarm/) |

如果手机访问不了 `raw.githubusercontent.com`，把地址里的
`https://raw.githubusercontent.com/EdwardRegal/egern-modules/main/` 换成
`https://cdn.jsdelivr.net/gh/EdwardRegal/egern-modules@main/` 即可。

## 安装

1. 复制上面任意一个插件的安装地址。
2. 打开 Loon → **配置** → **插件** → 右上角 `+` → 粘贴地址 → 保存并启用。
3. 确认 Loon 的 **MITM** 与**脚本**总开关已开启，根证书已生成、安装并在系统「设置 → 通用 → 关于本机 → 证书信任设置」中完全信任。

## 与 Egern 版的差异

- **存储不互通**：Loon 的脚本存储和 Egern 是两套，NodeSeek 的 Cookie 需要在 Loon 下用 Safari 重新打开一次 nodeseek.com 抓取；QQ 农场的去重记录同理从零开始。
- **随机签到改走插件参数**：NodeSeek 插件里有「随机签到」开关和「签到时间」Cron 参数，不再需要改存储键 `nodeseek_random`（脚本仍兼容该键）。
- **同一请求只跑一条 Request Script**：Loon 对同一请求只执行第一条命中的请求脚本，所以 Cookie 抓取排除了帖子页（`post-` 开头），帖子页交给 NodeDock 跳转插件处理；在帖子页不会抓 Cookie，打开任意其他页面即可。
- **图标**：Egern 的 SF Symbol 图标名在 Loon 插件里没有对应字段（`#!icon` 只接受图片 URL）；QQ 经典农场插件已带游戏图标（`qqfarm/icon.png`），NodeDock 插件已带 NodeSeek 图标（`nodedock/icon.png`），NodeSeek 签到插件暂未带图标。
- **通知细节**：QQ 农场通知的提示音/停留时长在 Loon 无对应项；点击复制 Code、NodeSeek 通知点击打开首页均保留。
- **QQ 农场匹配**：wss 握手经 MITM 后以 https 请求到达脚本，插件只匹配 `https://gate-obt.nqf.qq.com/`；Egern 版的 `http_captures` 在 Loon 不需要，MITM hostname 已覆盖。
- **QUIC 拒绝已移除**：Egern 版对 nodeseek.com 拒绝 QUIC 以便 MITM 拦截；Loon 版实测装上后 NodeDock 内回复帖子失败（关插件恢复），移除 QUIC 规则后跳转仍正常但回复仍失败，故不是 QUIC 的问题。现改为只跳转 UA 带 `Safari/` 的请求，NodeDock App 自己的请求（原生或内置 WebView，UA 无 Safari 标记）一律放行，避免 App 内加载帖子页被重定向回深链。

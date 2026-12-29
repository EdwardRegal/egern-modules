# Egern 模块合集

个人使用的 Egern 模块集合，每个模块独立放在子目录中，按需安装。

| 模块 | 功能 | 订阅地址（raw） | 目录 |
| --- | --- | --- | --- |
| NodeSeek 签到 | 用 Safari 打开 nodeseek.com 自动抓 Cookie，每天 8:00 签到并通知 | `https://raw.githubusercontent.com/EdwardRegal/egern-modules/main/nodeseek/nodeseek.yaml` | [nodeseek/](nodeseek/) |
| NodeSeek → NodeDock | 点开 NodeSeek 帖子链接时直接在 NodeDock 中打开 | `https://raw.githubusercontent.com/EdwardRegal/egern-modules/main/nodedock/nodedock-redirect.yaml` | [nodedock/](nodedock/) |
| QQ 经典农场 Code 抓取 | 抓取 QQ 经典农场登录网关链接中的 `code`，通知并一键复制 | `https://raw.githubusercontent.com/EdwardRegal/egern-modules/main/qqfarm/qqfarm-capture.yaml` | [qqfarm/](qqfarm/) |

如果手机访问不了 `raw.githubusercontent.com`，把订阅地址里的
`https://raw.githubusercontent.com/EdwardRegal/egern-modules/main/` 换成
`https://cdn.jsdelivr.net/gh/EdwardRegal/egern-modules@main/` 即可。

## 安装

1. 复制上面任意一个模块的订阅地址。
2. 打开 Egern → **工具** → **模块** → 右上角 `+` → 粘贴地址 → 保存。
3. 启用模块，并开启模块对应的 **MITM** 开关。
4. Egern → **工具** → **证书** 中生成并安装证书，然后在系统「设置 → 通用 → 关于本机 → 证书信任设置」中开启对 Egern 根证书的完全信任。

各模块的详细说明、排查步骤和注意事项见对应目录下的 `README.md`。

## Loon 插件版

三个模块另有 Loon 插件版（`.lpx`），功能与 Egern 版对应，见 [loon/](loon/)。

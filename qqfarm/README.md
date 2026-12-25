# QQ 经典农场 Code 抓取（Egern 模块）

用于在 iPhone / iPad 上通过 Egern 抓取 **QQ 经典农场** 小程序登录网关握手链接中的 `code`。

抓到后会自动弹出通知，**点击通知即可复制 Code**。模块只读取链接参数，不修改、不拦截游戏请求。

## 安装

1. 复制模块订阅地址：

   ```text
   https://raw.githubusercontent.com/EdwardRegal/egern-modules/main/qqfarm/qqfarm-capture.yaml
   ```

2. 打开 Egern → **工具** → **模块** → 右上角 `+` → 粘贴上面的地址 → 保存。
3. 启用模块，并开启模块对应的 **MITM** 开关。
4. 在 Egern → **工具** → **证书** 中生成并安装证书，然后在系统「设置 → 通用 → 关于本机 → 证书信任设置」中开启对 Egern 根证书的完全信任。
5. 彻底退出 QQ，再重新打开 QQ 并进入「QQ 经典农场」小程序。
6. 抓到 Code 后会弹出通知，点击通知即可将 Code 复制到剪贴板。

## 抓取内容

模块监听网关域名 `gate-obt.nqf.qq.com` 的握手请求，从链接中提取：

- `code`：登录 Code（会通知并复制）
- `ver`：客户端版本（显示在通知副标题）
- `openID`：OpenID（随 Code 一并保存在 Egern 本地存储中）
- `platform`：仅处理 `qq` 平台

匹配的请求格式示例：

```text
wss://gate-obt.nqf.qq.com/prod/ws?platform=qq&ver=1.18.2.25_20261218&code=XXXXXXXX&openID=
```

## 抓不到 / 没有通知时排查

按下面顺序检查：

1. **确认模块已启用**：Egern → 工具 → 模块 → 预览，确认「MITM」一栏显示 `gate-obt.nqf.qq.com`（如果 MITM 一栏为空，请删除模块后重新安装最新订阅）。
2. **确认已开启 MITM（HTTPS 解密）**：Egern → 全部连接 → 右上角 `...` → 开启全局 MITM；同时确认模块的 MITM 主机列表没有被禁用。
3. **确认证书已安装并完全信任**：Egern → 工具 → 证书 → 生成新证书 → 安装新证书；然后到 iOS「设置 → 通用 → 关于本机 → 证书信任设置」中打开 Egern 证书的完全信任。
4. **确认请求是否被解密**：开启模块自带的 HTTP 抓包后，彻底退出 QQ 并重新进入 QQ 经典农场，然后在 Egern 的 HTTP 抓包里搜索 `gate-obt.nqf.qq.com`。
   - 完全看不到该域名：MITM / 证书 / 代理未生效，或模块未真正启用，请重新检查第 1–3 步。
   - 能看到该域名但没有触发脚本：在 Egern 脚本页更新或重新添加模块，确认 `qqfarm-capture.js` 已下载成功；也可以删除模块后重新从订阅地址安装。
   - 能看到脚本运行记录但没弹通知：请把 Egern 的通知权限打开（iOS 设置 → 通知 → Egern）。
5. 抓 Code 时需要让 QQ 重新建立小程序的网关连接：请从多任务彻底划掉 QQ，再重新打开并进入 QQ 经典农场，而不是只切回前台。

如果手机网络无法访问 `raw.githubusercontent.com`，可以改用 jsDelivr 镜像安装模块：

```text
https://cdn.jsdelivr.net/gh/EdwardRegal/egern-modules@main/qqfarm/qqfarm-capture.yaml
```

## 注意事项

- 仅支持 **QQ** 平台，不处理微信平台的 Code。
- Code 通常具有时效性且只能使用一次，抓到后请尽快使用。
- 本模块不会自动上传 Code 到任何服务器，只保存在本机和剪贴板中。
- 模块请求放行后，Code 仍可能被 QQ 小游戏消耗。如机器人登录失败，请关闭农场小程序后重新进入以获取新的 Code。
- 请仅用于自己的账号，不要将抓到的 Code 分享给他人。
- 使用本模块需要 Egern 的脚本 / 模块功能，并自行完成证书安装与信任。

## 文件说明

| 文件 | 说明 |
| --- | --- |
| `qqfarm-capture.yaml` | Egern 模块配置（MITM 域名、脚本匹配规则） |
| `qqfarm-capture.js` | 抓取与通知脚本 |

## 免责声明

本项目仅供学习与个人账号调试使用。使用产生的一切后果由使用者自行承担。

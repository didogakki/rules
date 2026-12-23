# Bilibili Enhanced (Gateway Clean)

适配 Surge 透明网关（VIF）与多设备同步的哔哩哔哩三合一自托管模块：

1. **Biliverse 界面定制**：支持首页顶栏、底栏、标签页、分区页及 iPad「我的」页面精简定制。
2. **Surge 原生 JSON + Protobuf 全量去广告与空降助手**：
   - 使用自托管原生脚本 [`bilibili-json.js`](./bilibili-json.js) 完整实现原 Loon `http-response-jq` 被丢弃的 10 项 JSON 净化（首页推荐信息流 `x/v2/feed/index` 去广告并内置防空流兜底、竖屏 Story 去广告、开屏 `splash/show` 清理、直播间横幅与带货卡片移除、番剧提示清理、P2P Tracker 替换等）；
   - 保留 Protobuf gRPC 去广告、评论区置顶广告清理与空降助手（`bsbsb.top` 默认走 `DIRECT`，可通过模块参数将 `sponsorBlock` 设为 `#` 一键关闭外部查询等待）。
3. **网关友好规则边界**：
   - 移除原转换模块中不存在的 `落地` 默认策略与普通 `REJECT` 劣化规则；
   - PCDN / MCDN / 大陆 STUN / 191607 HTTPDNS / 内置 Google DoH 统一交由 [`../surge/Bilibili-Reject.list`](../surge/Bilibili-Reject.list) 以 `REJECT-NO-DROP,extended-matching` 处理；
   - 模块仅在开启时以 `REJECT-NO-DROP,extended-matching` 封禁未 MITM 的备用 API 域名（`api/app.biliapi.com|net`）及核心解密域名的裸 IP QUIC 旁路。

## 安装订阅地址

```text
https://raw.githubusercontent.com/didogakki/rules/main/bilibili-enhanced/Bilibili.Enhanced.sgmodule
```

> **前提说明**：启用本模块需在对应设备（或网关下游的所有观看设备）上安装并开启“完全信任” Surge 的 MITM 根证书；网关 `always-real-ip` 中请仅保留 `*.bilivideo.com/cn`、`upos-hz-mirrorakam.akamaized.net`、`*.hdslb.com`、`*.biliimg.com`、`passport.bilibili.com` 等媒体/图床域名，不要将需 MITM 的 API 域名放入 `always-real-ip`。

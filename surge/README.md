# Surge 分流规则

各清单只保存匹配条件。按需在配置的 [Rule] 中引用，策略和更新周期由设备指定。高频快速切线/协议回退清单建议使用 `REJECT-NO-DROP` 防止高频并发触发 Surge 自动静默丢包（`REJECT-DROP`）。示例按匹配优先级排列。

```ini
RULE-SET,https://raw.githubusercontent.com/didogakki/rules/main/surge/Douyin-PCDN.list,REJECT-NO-DROP,extended-matching,update-interval=86400
RULE-SET,https://raw.githubusercontent.com/didogakki/rules/main/surge/Douyin-UDP.list,REJECT-NO-DROP,extended-matching,update-interval=86400
RULE-SET,https://raw.githubusercontent.com/didogakki/rules/main/surge/Douyin-Direct.list,DIRECT,extended-matching,update-interval=86400
```

| 清单 | 用途与放置位置 |
| --- | --- |
| Tello-ePDG | Wi-Fi Calling 网关，选择支持 UDP 的美国线路 |
| PCDN-Reject | 通用预匹配拒绝，使用 `REJECT-NO-DROP,extended-matching` |
| Bilibili-Reject | B 站全量 P2P/MCDN（含云熵与第三方伪装域名、`chat.bilibili.com` P2P 信令）、跨海 CN STUN、低速 cosovbv 自动切线、`httpdns.bilivideo.com` 与 191607 HTTPDNS、内置 Google DoH 及裸 IP 广告埋点拦截 |
| Bilibili-Direct | B 站流媒体、图床与接口直连（含 `extended-matching`，置于 `Bilibili-Reject` 之后） |
| Douyin-PCDN | 字节系 PCDN / MCDN、内置 HTTPDNS（防死节点裸 IP 直连）、全域名 `p26`/`v26` 与大陆移动/广电/教育网图床黑洞快速回退、大陆 CN 点播与抖音图床（`douyinvod.com`/`douyinpic.com`）切海外兜底拒绝 |
| Douyin-UDP | 拒绝跨海大陆 `GEOIP,CN` 的全部 `UDP 443`（防跨境 QUIC 握手超时黑洞，放行海外高速 `zjcdn.com` 与海外图床 HTTP/3）及字节接口、`ndcpp.com` UDP |
| Douyin-Direct | 字节调度、长连接及 `zjcdn.com` 海外高速 CDN，放在广告过滤前 |
| Media-Direct | 字节系（抖音 / 番茄 / 头条 / 电商）与小红书（`xhscdn.com` / `rednotecdn.com`）全量流媒体、图床与接口直连，置于广告过滤后 |
| Business | 按路由需求组合的站点，放在广告过滤和 `cdn.miyusecret.cn` 精确例外之后 |
| Business-Fallback | 需要独立选择备用线路的站点 |
| Weibo-Direct | 微博与图片域名（`sinaimg.cn` / `weibocdn.com` / `weibo.com`）直连，`weibo.cn` 单独归入 `Business` |
| Tobuerma | Telegram 小程序视频站 `video.tobuerma.com`（页面 / `api/rpc` / 静态资源）与其分片所在的 R2 桶 `1f4a664e…r2.cloudflarestorage.com`；同一 `RULE-SET` 策略管两域，切代理只改引用行的策略 |

业务组合按策略划分，域名可能属于不同服务。更新时避免跨清单添加重叠后缀。

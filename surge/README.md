# Surge 分流规则

各清单只保存匹配条件。按需在配置的 [Rule] 中引用，策略和更新周期由设备指定。示例按匹配优先级排列。

```ini
RULE-SET,https://raw.githubusercontent.com/didogakki/rules/main/surge/Douyin-PCDN.list,REJECT,extended-matching,update-interval=86400
RULE-SET,https://raw.githubusercontent.com/didogakki/rules/main/surge/Douyin-UDP.list,REJECT,extended-matching,update-interval=86400
RULE-SET,https://raw.githubusercontent.com/didogakki/rules/main/surge/Douyin-Direct.list,DIRECT,extended-matching,update-interval=86400
```

| 清单 | 用途与放置位置 |
| --- | --- |
| Tello-ePDG | Wi-Fi Calling 网关，选择支持 UDP 的美国线路 |
| PCDN-Reject | 通用预匹配拒绝，使用 REJECT,extended-matching |
| Bilibili-Reject | B 站 P2P/MCDN、跨海 CN STUN、低速 cosovbv 自动切线、191607 HTTPDNS、内置 Google DoH 及裸 IP 广告埋点拦截 |
| Bilibili-Direct | B 站流媒体、HTTPDNS、图床与接口直连（含 extended-matching，置于 Bilibili-Reject 之后） |
| Douyin-PCDN | 抖音 PCDN / MCDN、限速黑洞节点及大陆 CN 视频/直播节点兜底拒绝 |
| Douyin-UDP | 拒绝指定域名的 UDP 443（放行 zjcdn.com HTTP/3）和 ndcpp.com 的全部 UDP |
| Douyin-Direct | 字节调度、HTTPDNS、长连接及 zjcdn.com 海外高速 CDN，放在广告过滤前 |
| Business | 按路由需求组合的站点，放在广告过滤和 cdn.miyusecret.cn 精确例外之后 |
| Business-Fallback | 需要独立选择备用线路的站点 |
| Weibo-Direct | 微博与图片域名直连，weibo.cn 单独归入 Business |

业务组合按策略划分，域名可能属于不同服务。更新时避免跨清单添加重叠后缀。

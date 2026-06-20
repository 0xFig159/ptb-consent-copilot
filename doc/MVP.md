# PTB Consent Copilot

## Track

Agentic Web

## 一句话

把任意 Sui PTB 转成用户能读懂的风险同意书：资产流向、权限、最坏情况、可撤销性；签名前生成链上 ConsentReceipt。

## 为什么更容易拿奖金

- 赛道命题命中明确：不是泛工具，而是用 Sui/Walrus/DeepBook 的核心原语完成闭环。
- MVP 小：评委可以在 3-5 分钟内看完端到端流程。
- 差异化清楚：避开 0xFig159 的 DeepBook Intent Router：不做自然语言下单/路由，而做所有 PTB 的签名前解释和同意证据。竞品 Intent Engine 更偏 text->PTB，本项目偏 PTB->human consent。

## 获奖理由

- **解决真实 UX 痛点**：用户看不懂 PTB 是 Sui dApp 普遍问题，签名前解释比再做一个交易 bot 更基础。
- **Sui 原语不可替代**：PTB dry-run、对象变化、资产流向、签名前 ConsentReceipt 都是 Sui 特有优势。
- **小而完整**：输入 PTB → 风险解释 → 用户确认 → 链上收据，demo 很短但闭环强。
- **生态价值高**：可作为其他 Sui dApp 的安全组件，长期价值比单一应用更容易讲。
- **获奖风险**：不能只做静态解释器；需要展示至少两类真实风险检查，如高滑点、权限/对象转移、未知 package。

## MVP 范围

1) 输入 PTB JSON 或 dApp 链接；2) dry-run + 规则检查；3) AI 生成中文/英文同意摘要；4) 用户签名铸造 ConsentReceipt；5) demo 用 swap、授权、支付三种 PTB。

## 不做

- 不做完整商业后台。
- 不做多链。
- 不做复杂权限/策略市场，除非 demo 已跑通。

## Demo 脚本

1. 打开项目首页，看 1 屏说明和当前 testnet 状态。
2. 连接钱包或进入 demo mode。
3. 完成一笔核心链上动作。
4. 展示对象/交易 digest/可验证数据位置。
5. 用 30 秒解释为什么 Sui/Walrus/DeepBook 让这个方案成立。

## 最小提交材料

- Logo：1:1 PNG/SVG。
- GitHub：公开仓库，README 有 quick start。
- Demo Video：≤ 5 分钟，YouTube 优先。
- Website：Cloudflare/Vercel 可访问。
- Deployment：Testnet package/object id 或 Walrus blob id。
- DeepSurge：项目页、赛道、截图、链接齐全。

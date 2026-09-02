# Agent Note: 复现分享协议版本化 + 卦象级还原回归

Status: implemented — 2026-09-02 落地：SharePayload 加版本位 v=1，未知版本拒绝；回归补卦象级逐字段还原断言

## Problem

roadmap V1 项「复现分享稳定可还原同一次卦象（回归已覆盖）」：原 `share.test.ts` 仅 2 个参数级用例（参数往返、拒绝坏参数），**没有卦象级还原断言**——`sharePayloadToCastingResult` 还原出的变卦/爻值是否正确未被验证，括号承诺空头。另：分享协议无版本位，未来派生算法升级（如修正变卦计算）会破坏旧链接的复现一致性。

## Alternatives considered

1. **只补测试不加版本位（YAGNI 倾向）**：参数演进问题（今天 h/m/src 三参数，未来可能加参数/改派生）没有制度性出口；一旦派生逻辑升级，旧链接静默复现错误，无版本位无法兜底。
2. **参数白名单/schema 化**：当前仅 3 参数，过度设计。
3. **版本位 + 卦象级回归（采纳）**：`SharePayload.v`（缺省 1）——encode 输出 `v=1`，decode 缺省按 v1 解读（历史链接兼容）、非 1 拒绝（防还原错误）；派生逻辑升级时 bump 版本并按版本路由。成本近零，立起「参数演进规则」骨架。

## Decision

- `types.ts`：`SharePayload` 增可选 `v?: number`（缺省 1）。
- `share.ts`：`encodeShare` 输出版本位并拒绝未知版本；`decodeShare` 缺省 `v=1`（兼容无 v 的历史链接）、未知/非法版本返回 null；`sharePayloadToCastingResult` 保持 v1 逻辑不变。
- `share.test.ts` 重写：编码 5 例（往返含 v、缺省兼容、未知/非法版本拒绝、encode 拒绝未知版本、坏参数）+ **卦象级还原 4 例**（带动爻逐字段一致、无动爻且变卦=本卦、全六爻皆动、source 透传）——用真实 `castManual` 起卦结果走 encode→decode→还原全链路断言。
- 参数演进两条规则（写入本 note 供后续）：① 新信息先进「能派生吗」判断，可派生不进 payload；② 派生逻辑升级必须 bump `v`，decode 按版本路由。
- 消费方无需改动：所有 `encodeShare({h,m,src})` 调用缺省即输出 v=1。

## Consequences

- 「复现稳定可还原」由测试实锤：36 test 全绿（share 9 例），真实起卦→链接→还原逐字段一致。
- 协议骨架成立：日后加参数或改派生时有明确出口；旧链接永远按缺省 v1 还原。
- 已发出的历史链接（无 `v`）不受影响。
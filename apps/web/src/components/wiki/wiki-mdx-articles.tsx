import { HexagramCompareView } from "@/components/wiki/interactive/hexagram-compare-view";
import { YaoSandboxView } from "@/components/wiki/interactive/yao-sandbox-view";

/** 预渲染 MDX 等价内容（避免 RSC + 互动组件序列化问题）。 */
export function YinYangWikiArticle() {
  return (
    <article className="doc-body doc-body--mdx">
      <blockquote>一切对立统一与生生不息的根本模型。</blockquote>
      <p>阴阳并非两种孤立割裂的实体，而是宇宙间万事万物处于对立统一、互相依附、彼此消长与流转转化的相对属性。</p>
      <h2>爻的两种画法与体验沙盒</h2>
      <p>纯阳一笔直连（阳爻），纯阴中间断开（阴爻）。六爻的演变本质上就是阴阳二气在六个时位上的消长排布。</p>
      <YaoSandboxView />
      <h2>纯阳与纯阴：乾坤二卦对比</h2>
      <HexagramCompareView
        primaryId={1}
        changedId={2}
        primaryTitle="纯阳（乾为天）"
        changedTitle="纯阴（坤为地）"
        note="乾坤六爻完全相反，阴阳互为对立互根的两极"
      />
    </article>
  );
}

export function MovingLinesWikiArticle() {
  return (
    <article className="doc-body doc-body--mdx">
      <p>动爻与变卦推演（互动组件见单卦页沙盒）。</p>
      <YaoSandboxView initialLines="111111" caption="翻转爻位观察本卦与变卦" />
    </article>
  );
}

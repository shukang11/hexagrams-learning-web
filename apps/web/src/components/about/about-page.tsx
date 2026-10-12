import Link from "next/link";

export function AboutPage() {
  return (
    <div className="sa-container sa-container--prose about-page">
      <header className="about-hero">
        <h1>关于周易策问</h1>
        <p className="about-lead">
          我们想帮「心里有事想问、又不想被晦涩术语吓跑」的人，用易经的仪式感把一件事问清楚——起卦有章法，卦象看得懂，还能把结果整理成一段话，交给
          ChatGPT、Claude 等你惯用的 AI 一起参赞。
          <strong>本站替你起卦、整理、研学；解卦由你在外部完成。</strong>
        </p>
        <ul className="about-pills" aria-label="产品特征">
          <li>仪式起卦</li>
          <li>一键策问稿</li>
          <li>问事留在本机</li>
        </ul>
      </header>

      <section className="about-section" aria-labelledby="about-who">
        <h2 id="about-who">为谁而做</h2>
        <p>如果你日常已经在用 AI 想问题，又希望起卦这一步庄重、清楚、能重复——这里按你的节奏设计了三类常见情境。</p>
        <div className="audience-grid">
          <div className="sa-card audience-card">
            <h3>第一次起卦</h3>
            <p>跟着步骤掷爻或排卦，本卦、动爻、变卦和经文会摆在一起；看不懂术语也能先复制「策问稿」去问 AI。</p>
          </div>
          <div className="sa-card audience-card">
            <h3>想留住这一次卦</h3>
            <p>
              可以把策问稿存进自己的笔记，或生成分享链接，让对方看到<strong>同一张卦</strong>——不会带上你私下写下的问话原文。
            </p>
          </div>
          <div className="sa-card audience-card">
            <h3>想往下读易道</h3>
            <p>从一卦出发，顺着知识文档往八卦、五行、经传里走；64 卦罗盘则适合随时翻看、对照。</p>
          </div>
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-flow">
        <h2 id="about-flow">一次策问，怎样走完</h2>
        <p>
          我们希望你在<strong>一次起卦 → 一复制 → 一解卦</strong>里就能闭环：过程不绕弯，交给 AI 的内容整齐好读。
        </p>
        <ol className="flow-steps">
          <li className="flow-step">
            <span className="flow-step-num" aria-hidden="true">1</span>
            <h3>凝神问事</h3>
            <p>写下心中所占，用铜钱、手排或时辰起卦。卦成之后，本卦与变卦、动爻位置、相关原文一并呈现。</p>
          </li>
          <li className="flow-step">
            <span className="flow-step-num" aria-hidden="true">2</span>
            <h3>看懂局势</h3>
            <p>解卦看板用「势能、转机、行动心法」等维度帮你收束信息；需要原文时也在同一屏。</p>
          </li>
          <li className="flow-step">
            <span className="flow-step-num" aria-hidden="true">3</span>
            <h3>请 AI 参赞</h3>
            <p>一键复制策问稿，粘贴到你熟悉的大模型里继续追问。用哪种写法（便于人读 / 便于机器读）由你在看板里自选。</p>
          </li>
        </ol>
        <p className="flow-note">
          分享链接只为「复现这一卦」——方便朋友或未来的你对照，<strong>不会泄露你输入框里的私密问话</strong>。
        </p>
      </section>

      <section className="about-section" aria-labelledby="about-paths">
        <h2 id="about-paths">三条路，可以并行</h2>
        <p>有人为事而来，有人为学而来；三条路径在站点里彼此打通，你不必一次走完。</p>
        <div className="paths-row">
          <Link href="/start/" className="path-link-card">
            <span className="path-tag">路径 A</span>
            <strong>遇卦策问</strong>
            <p>从问事到起卦、看板、策问稿，完成决策闭环。</p>
          </Link>
          <Link href="/wiki/" className="path-link-card">
            <span className="path-tag">路径 B</span>
            <strong>系统研习</strong>
            <p>在知识文档里按主题阅读，建立概念，而不是死记卦名。</p>
          </Link>
          <Link href="/gua/" className="path-link-card">
            <span className="path-tag">路径 C</span>
            <strong>64 卦罗盘</strong>
            <p>速查、对照、深入单卦，工具与阅读随时切换。</p>
          </Link>
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-boundary">
        <h2 id="about-boundary">请带着这样的预期使用</h2>
        <div className="boundary-grid">
          <div className="sa-card boundary-card boundary-card--scope">
            <h3>你会得到</h3>
            <ul>
              <li>有仪式感的起卦体验，和一张能讲清楚的卦象看板</li>
              <li>六十四卦详解与可检索的知识文档</li>
              <li>可复制策问稿、生成复现链接，自行留存问事</li>
              <li>无需注册即可使用</li>
            </ul>
          </div>
          <div className="sa-card boundary-card boundary-card--limits">
            <h3>我们不会</h3>
            <ul>
              <li>在站内替你断卦、接大模型或收费订阅</li>
              <li>把问话原文塞进分享链接，或做账号云同步</li>
              <li>
                提供命理、投资、医疗等<strong>专业咨询</strong>——这里是研习与自我观照的助手
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-privacy">
        <h2 id="about-privacy">你的问事，留在你手里</h2>
        <ul className="privacy-list">
          <li>
            <strong>不上传问话</strong>
            <span>占问内容留在你的浏览器会话里参与展示与复制，不由我们代为保存或建用户档案。</span>
          </li>
          <li>
            <strong>自己留存</strong>
            <span>请用策问稿、下载文本或分享链接留住这一次卦；换设备时请自行带走这些副本。</span>
          </li>
          <li>
            <strong>分享</strong>
            <span>链接只用于分享卦象本身，方便他人或日后复现，不包含你的私密措辞。</span>
          </li>
        </ul>
      </section>

      <section className="about-section" aria-labelledby="about-knowledge">
        <h2 id="about-knowledge">既是工具，也是学案</h2>
        <p>
          卦辞、爻辞与专题文章来自同一套易学知识体系，随站点一起发布，方便你对照阅读。起卦遇到生僻概念，可以立刻跳到知识文档；想系统入门，也可以从
          Wiki 封面按主题慢慢读。
        </p>
      </section>

      <section className="about-section" aria-labelledby="about-faq">
        <h2 id="about-faq">常见疑问</h2>
        <div className="about-faq">
          <details>
            <summary>分享出去，别人能看到我问了什么吗？</summary>
            <p>看不到。链接只为了还原「这一卦」长什么样，不会附带你在本站写下的占问句子。</p>
          </details>
          <details>
            <summary>复制给 AI 时，两种策问稿该怎么选？</summary>
            <p>内容是一样的：一种像写给朋友看的说明，一种更偏条目式、方便 AI 抓重点。你在看板里预览满意再复制即可。</p>
          </details>
          <details>
            <summary>手机和电脑上的记录能自动同步吗？</summary>
            <p>目前不能。请保存分享链接或策问稿副本；站内策问档案列表等功能将在后续版本补齐。</p>
          </details>
          <details>
            <summary>为什么站内没有「一键解卦」？</summary>
            <p>
              我们专注把起卦与卦象整理做好，把阐释交给你信任的 AI 或你自己的理解——避免黑箱断语，也让你能反复追问、修正。
            </p>
          </details>
        </div>
      </section>

      <div className="about-cta">
        <Link href="/start/" className="sa-btn sa-btn--primary">凝神起卦</Link>
        <Link href="/wiki/" className="sa-btn sa-btn--secondary">浏览知识文档</Link>
        <Link href="/gua/" className="sa-btn sa-btn--ghost">64 卦速查</Link>
      </div>

      <p className="about-back">
        <Link href="/">← 返回首页</Link>
      </p>
    </div>
  );
}

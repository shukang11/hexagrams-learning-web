import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { remarkInlineNote } from "@/lib/remark-inline-note";

interface WikiMarkdownProps {
  content: string;
}

const wikiMarkdownComponents: Components = {
  table: ({ children }) => (
    <div className="md-table-wrap">
      <table className="doc-table">{children}</table>
    </div>
  ),
};

export function WikiMarkdown({ content }: WikiMarkdownProps) {
  return (
    <article className="doc-body">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkInlineNote]} components={wikiMarkdownComponents}>
        {content}
      </ReactMarkdown>
    </article>
  );
}

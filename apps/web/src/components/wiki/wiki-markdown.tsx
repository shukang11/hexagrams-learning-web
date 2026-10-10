import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { remarkInlineNote } from "@/lib/remark-inline-note";

interface WikiMarkdownProps {
  content: string;
}

export function WikiMarkdown({ content }: WikiMarkdownProps) {
  return (
    <article className="doc-body prose-doc">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkInlineNote]}>{content}</ReactMarkdown>
    </article>
  );
}

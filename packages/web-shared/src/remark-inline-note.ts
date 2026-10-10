import { visit } from "unist-util-visit";

/** `（note：…）` → HTML span.md-note（对齐 content-standards）。 */
export function remarkInlineNote() {
  return (tree: { type: string; children?: unknown[] }) => {
    visit(tree, "text", (node: { value?: string }, index, parent) => {
      if (!parent || index === undefined || !node.value) return;
      const pattern = /（note：([\s\S]+?)）/g;
      if (!pattern.test(node.value)) return;
      pattern.lastIndex = 0;
      const parts: unknown[] = [];
      let last = 0;
      let m: RegExpExecArray | null;
      const value = node.value;
      while ((m = pattern.exec(value))) {
        if (m.index > last) parts.push({ type: "text", value: value.slice(last, m.index) });
        parts.push({
          type: "html",
          value: `<span class="md-note" title="注">${m[1]}</span>`
        });
        last = m.index + m[0].length;
      }
      if (last < value.length) parts.push({ type: "text", value: value.slice(last) });
      (parent as { children: unknown[] }).children.splice(index, 1, ...parts);
    });
  };
}

// Older posts use `#` (h1) for chapters, which gives the page several h1s next
// to the title and hides those chapters from the TOC (it lists h2/h3 only).
// Rule: if a document contains any depth-1 heading, every heading moves down one
// level (capped at h6); otherwise the document is left untouched. All-or-nothing
// per document, so relative levels never change and no per-post flag is needed.

function collectHeadings(node, out) {
  if (node.type === 'heading') out.push(node);
  if (Array.isArray(node.children)) {
    for (const child of node.children) collectHeadings(child, out);
  }
  return out;
}

export default function remarkDemoteHeadings() {
  return (tree) => {
    const headings = collectHeadings(tree, []);
    if (!headings.some((heading) => heading.depth === 1)) return;
    for (const heading of headings) heading.depth = Math.min(heading.depth + 1, 6);
  };
}

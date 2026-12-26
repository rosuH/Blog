// Plain text drawn from a post's Markdown source: the length shown beside a title
// and the opening line shown under it when the post has no summary of its own.

function plainText(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>\n]+>/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/(\*\*|__|~~|`)/g, '')
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, '');
}

const withoutCode = (markdown: string) =>
  markdown.replace(/^\s*(```|~~~)[\s\S]*?^\s*\1\s*$/gm, '').replace(/<!--[\s\S]*?-->/g, '');

/** 字数：一个汉字算一个，一个英文单词或数字算一个；代码块不算。 */
export function countWords(markdown = ''): number {
  const text = plainText(withoutCode(markdown));
  const han = text.match(/\p{Script=Han}/gu)?.length ?? 0;
  const words = text.match(/[\p{Script=Latin}\d]+(?:[.'’_-][\p{Script=Latin}\d]+)*/gu)?.length ?? 0;
  return han + words;
}

/** 正文第一段文字（跳过标题、图片、引用、列表、表格和公式），最多 maxLength 个字符。 */
export function firstParagraph(markdown = '', maxLength = 90): string {
  for (const block of withoutCode(markdown).split(/\n\s*\n/)) {
    if (/^\s*(?:#{1,6}\s|>|[-*+]\s|\d+\.\s|\||\$\$|---)/.test(block)) continue;
    const text = plainText(block).replace(/\s+/g, ' ').trim();
    if (!text) continue;
    return text.length > maxLength ? `${text.slice(0, maxLength).trimEnd()}…` : text;
  }
  return '';
}

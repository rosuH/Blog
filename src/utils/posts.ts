import type { CollectionEntry } from 'astro:content';
import { firstParagraph } from './post-text';

export type BlogPost = CollectionEntry<'blog'>;
export type ArchiveGroup = readonly [year: string, posts: BlogPost[]];

export function getSortedPosts(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function getLatestPosts(posts: BlogPost[], count = 5): BlogPost[] {
  return getSortedPosts(posts).slice(0, count);
}

export function getArchiveGroups(posts: BlogPost[]): ArchiveGroup[] {
  const groups = getSortedPosts(posts).reduce((map, post) => {
    const year = String(post.data.date.getFullYear());
    const bucket = map.get(year) ?? [];
    bucket.push(post);
    map.set(year, bucket);
    return map;
  }, new Map<string, BlogPost[]>());

  return Array.from(groups.entries());
}

/** 行里的说明：作者写的摘要，没有就取正文第一段。 */
export function getSummary(post: BlogPost): string {
  return post.data.description || post.data.excerpt || firstParagraph(post.body);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** 文章页：2021.08.23 */
export function formatFullDate(date: Date): string {
  return `${formatYearMonth(date)}.${pad(date.getDate())}`;
}

/** 首页和文末的行：2021.08 */
export function formatYearMonth(date: Date): string {
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}`;
}

/** 归档页，年份在小标题里：08.23 */
export function formatMonthDay(date: Date): string {
  return `${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
}

// A series is a base title plus an ordinal mark: （一）…（十）, 其一…其十, or （续） (= part 2).
// A post titled exactly like a base joins as part 0 (启用 HTTPS 札记 → 启用 HTTPS 札记（续）).
const SERIES_MARK = /（[一二三四五六七八九十]+）|其[一二三四五六七八九十]+|（续）/;

function cjkOrdinal(numeral: string): number {
  const digit = (char?: string) => (char ? '一二三四五六七八九'.indexOf(char) + 1 : 0);
  const [tens, ones] = numeral.split('十');
  return ones === undefined ? digit(tens) : (tens ? digit(tens) : 1) * 10 + digit(ones);
}

function seriesMark(title: string): { base: string; order: number } | null {
  const match = SERIES_MARK.exec(title);
  if (!match) return null;
  const base = title.slice(0, match.index).replace(/[\s：·]+$/, '');
  if (!base) return null;
  const order = match[0] === '（续）' ? 2 : cjkOrdinal(match[0].replace(/[（）其]/g, ''));
  return { base, order };
}

export function getSeriesAdjacent(
  post: BlogPost,
  posts: BlogPost[],
): { prev: BlogPost | null; next: BlogPost | null } {
  const bases = new Set(posts.map((p) => seriesMark(p.data.title)?.base));
  const entryOf = (p: BlogPost) => {
    const title = p.data.title.trim();
    return seriesMark(p.data.title) ?? (bases.has(title) ? { base: title, order: 0 } : null);
  };

  const own = entryOf(post);
  if (!own) return { prev: null, next: null };

  const series = posts
    .flatMap((p) => {
      const entry = entryOf(p);
      return entry && entry.base === own.base ? [{ p, order: entry.order }] : [];
    })
    .sort((a, b) => a.order - b.order || a.p.data.date.valueOf() - b.p.data.date.valueOf());
  const index = series.findIndex(({ p }) => p.id === post.id);
  if (series.length < 2 || index === -1) return { prev: null, next: null };

  return { prev: series[index - 1]?.p ?? null, next: series[index + 1]?.p ?? null };
}

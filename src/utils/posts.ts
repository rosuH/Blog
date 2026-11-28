import type { CollectionEntry } from 'astro:content';

export type BlogPost = CollectionEntry<'blog'>;
export type ArchiveGroup = readonly [year: string, posts: BlogPost[]];

export interface ArchiveSummary {
  totalPosts: number;
  totalYears: number;
  recentYears: string[];
}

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

export function getArchiveSummary(posts: BlogPost[], recentYearCount = 3): ArchiveSummary {
  const groups = getArchiveGroups(posts);

  return {
    totalPosts: getSortedPosts(posts).length,
    totalYears: groups.length,
    recentYears: groups.slice(0, recentYearCount).map(([year]) => year),
  };
}

export function formatFullDate(date: Date): string {
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function formatMonthDay(date: Date): string {
  return date.toLocaleDateString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
  });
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

// Replaces <img data-media-marker="1"> nodes with the final <picture> or
// <figure data-livephoto> hast subtree, using the JSON payload that
// remark-media stored on data-media.

function h(tag, props = {}, children = []) {
  return { type: 'element', tagName: tag, properties: props, children };
}
function text(value) { return { type: 'text', value }; }

// The alt doubles as the visible caption only when it reads like one.
// Placeholder and filename-like alts (pic, IMG_0001.png, sample-heic) stay on
// the <img> but are not printed under the image.
const PLACEHOLDER_ALT = /^(pic\d*|img|image|photo|screenshot|截图|图片?)$/i;
const FILENAME_ALT = /\.(png|jpe?g|gif|webp|heic|mov)$/i;
const BARE_TOKEN_ALT = /^[A-Za-z0-9][A-Za-z0-9_.@-]*$/;

export function captionText(alt) {
  const caption = typeof alt === 'string' ? alt.trim() : '';
  if (!caption || PLACEHOLDER_ALT.test(caption) || FILENAME_ALT.test(caption) || BARE_TOKEN_ALT.test(caption)) {
    return '';
  }
  return caption;
}

// figcaption is always the figure's last child, below the media. It is
// aria-hidden because the same words already reach assistive tech (img alt, or
// the zoom button's label), so they are not read twice.
function figureNode(children, caption, className, props = {}) {
  const content = caption
    ? [...children, h('figcaption', { 'aria-hidden': 'true' }, [text(caption)])]
    : children;
  return h('figure', { class: className, ...props }, content);
}

// Standalone images open the lightbox through a real <button>, so keyboard and
// AT users can reach it. A button's children are presentational (the inner img
// alt is not announced), so the caption joins the button's label.
function zoomFigure(media, alt, className = 'media-figure') {
  const caption = captionText(alt);
  const button = h('button', {
    type: 'button',
    class: 'media-zoom',
    'aria-label': caption ? `查看大图：${caption}` : '查看大图',
  }, [media]);
  return figureNode([button], caption, className);
}

function pictureNode({ key, alt, width, height, products, loading = 'lazy' }) {
  const base = `/_media/${key}`;
  const has2x = !!products.still_2x_jpg;
  const avifSrcset = has2x
    ? `${base}/${products.still_1x_avif} 1x, ${base}/${products.still_2x_avif} 2x`
    : `${base}/${products.still_1x_avif} 1x`;
  const webpSrcset = has2x
    ? `${base}/${products.still_1x_webp} 1x, ${base}/${products.still_2x_webp} 2x`
    : `${base}/${products.still_1x_webp} 1x`;
  const img = h('img', {
    src: `${base}/${products.still_1x_jpg}`,
    width, height, alt,
    loading, decoding: 'async',
    style: `aspect-ratio: ${width} / ${height}`,
  });
  if (has2x) img.properties.srcset = `${base}/${products.still_2x_jpg} 2x`;
  return h('picture', {}, [
    h('source', { type: 'image/avif', srcset: avifSrcset }),
    h('source', { type: 'image/webp', srcset: webpSrcset }),
    img,
  ]);
}

function livePhotoNode({ stillKey, videoKey, alt, width, height, products, loading = 'lazy' }) {
  const videoBase = `/_media/${videoKey}`;
  const picture = pictureNode({ key: stillKey, alt, width, height, products, loading });
  const video = h('video', {
    class: 'livephoto-video',
    'data-lp-video': '',
    muted: true,
    playsinline: true,
    preload: 'none',
    width, height,
    'aria-hidden': 'true',
  }, [
    products.video_hevc
      ? h('source', { src: `${videoBase}/${products.video_hevc}`, type: 'video/mp4; codecs="hvc1"' })
      : null,
    products.video_h264
      ? h('source', { src: `${videoBase}/${products.video_h264}`, type: 'video/mp4' })
      : null,
  ].filter(Boolean));
  const badge = h('button', {
    type: 'button',
    class: 'livephoto-badge',
    'aria-label': 'Live Photo — 悬停或长按播放',
  }, [
    {
      type: 'element', tagName: 'svg',
      properties: { viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': 'true' },
      children: [
        h('circle', { cx: 8, cy: 8, r: 6.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }),
        h('circle', { cx: 8, cy: 8, r: 3.6, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }),
        h('circle', { cx: 8, cy: 8, r: 1.4, fill: 'currentColor', class: 'livephoto-dot' }),
      ],
    },
    h('span', {}, [text('LIVE')]),
  ]);
  const frame = h('div', {
    class: 'livephoto-frame',
    style: `aspect-ratio: ${width} / ${height};`,
  }, [picture, video, badge]);
  const orientationClass = height > width ? ' media-figure--portrait' : ' media-figure--landscape';
  // No zoom button: the LIVE badge is this figure's control.
  return figureNode([frame], captionText(alt), `livephoto media-figure media-figure--livephoto${orientationClass}`, {
    'data-livephoto': '',
    'data-state': 'idle',
  });
}

function generatedPictureNode(payload, loading = 'lazy') {
  return pictureNode({
    key: payload.stillKey,
    alt: payload.alt,
    width: payload.width,
    height: payload.height,
    products: payload.products,
    loading,
  });
}

// Width-based responsive <picture> for content raster images: AVIF source +
// WebP fallback img, mirroring Astro's srcset/sizes so delivery isn't regressed.
function rasterPictureNode(payload, loading = 'lazy') {
  const { key, widths, products, width, height, alt, title } = payload;
  const base = `/_media/${key}`;
  const avifSrcset = widths.map((w) => `${base}/${products[`avif_${w}`]} ${w}w`).join(', ');
  const webpSrcset = widths.map((w) => `${base}/${products[`webp_${w}`]} ${w}w`).join(', ');
  const sizes = '(min-width: 740px) 700px, 100vw';
  const largest = widths[widths.length - 1];

  const imgProps = {};
  // title first so order matches Astro's output (and the responsive-markup test).
  if (title) imgProps.title = title;
  Object.assign(imgProps, {
    src: `${base}/${products[`webp_${largest}`]}`,
    srcset: webpSrcset,
    sizes,
    width,
    height,
    alt,
    loading,
    decoding: 'async',
    style: `aspect-ratio: ${width} / ${height}`,
  });

  return h('picture', {}, [
    h('source', { type: 'image/avif', srcset: avifSrcset, sizes }),
    h('img', imgProps),
  ]);
}

function isWhitespace(node) {
  return node.type === 'text' && /^\s*$/.test(node.value || '');
}

function paragraphHasOnlyChild(paragraph, child) {
  if (!paragraph || paragraph.type !== 'element' || paragraph.tagName !== 'p') return false;
  return paragraph.children.every((node) => node === child || isWhitespace(node));
}

function replaceStandaloneParagraph(parent, index, grandparent, parentIndex, replacement) {
  if (parent && paragraphHasOnlyChild(parent, parent.children[index]) && grandparent && parentIndex >= 0) {
    grandparent.children[parentIndex] = replacement;
    return true;
  }
  return false;
}

function walk(node, visit, parent = null, index = -1, grandparent = null, parentIndex = -1) {
  if (!node || typeof node !== 'object') return;
  visit(node, parent, index, grandparent, parentIndex);
  if (Array.isArray(node.children)) {
    for (let i = 0; i < node.children.length; i++) {
      walk(node.children[i], visit, node, i, parent, index);
    }
  }
}

export default function rehypeMedia() {
  return (tree) => {
    let imageCount = 0;
    walk(tree, (node, parent, index, grandparent, parentIndex) => {
      if (node.type !== 'element' || node.tagName !== 'img') return;
      imageCount++;
      const isFirstImage = imageCount === 1;
      const loading = isFirstImage ? 'eager' : 'lazy';
      // Defaults from non-HEIC pass-through (already preserved by remark)
      const props = node.properties || {};
      if (!props['dataMediaMarker'] && !props['data-media-marker']) {
        // ensure loading/decoding hints (works for property-cased and dash-cased)
        if (props.alt == null) props.alt = '';
        if (props.loading == null) props.loading = loading;
        if (props.decoding == null) props.decoding = 'async';
        const w = props.width;
        const h = props.height;
        if (w && h) {
          const existing = props.style || '';
          const extra = `aspect-ratio: ${w} / ${h}`;
          props.style = existing ? `${existing}; ${extra}` : extra;
        }
        if (parent?.tagName === 'a') return;
        const figure = zoomFigure(node, props.alt);
        replaceStandaloneParagraph(parent, index, grandparent, parentIndex, figure);
        return;
      }
      // Marker is set — this img MUST be replaced. If anything goes wrong
      // (missing payload, parse error), drop the node entirely rather than
      // leaving a broken <img src=".heic"> in the output.
      if (!parent) return;
      const raw = props.dataMedia ?? props['data-media'];
      let payload = null;
      if (raw) {
        try { payload = JSON.parse(raw); } catch { payload = null; }
      }
      if (!payload) {
        // Replace with a comment instead of splicing so the walker's index
        // stays correct for any siblings. The comment is a diagnostic
        // breadcrumb and renders as nothing visible.
        parent.children[index] = {
          type: 'comment',
          value: ' rehype-media: media payload missing or unparseable ',
        };
        return;
      }
      const picture = payload.kind === 'raster'
        ? rasterPictureNode(payload, loading)
        : generatedPictureNode(payload, loading);
      // Raster content images keep the plain media-figure class (visual parity
      // with pre-pipeline standalone images); HEIC stills stay --generated.
      const figureClass = payload.kind === 'raster'
        ? 'media-figure'
        : 'media-figure media-figure--generated';
      const figure = payload.kind === 'livephoto'
        ? livePhotoNode({ ...payload, loading })
        : zoomFigure(picture, payload.alt, figureClass);
      if (replaceStandaloneParagraph(parent, index, grandparent, parentIndex, figure)) return;
      parent.children[index] = picture;
    });
  };
}

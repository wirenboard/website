import { closeSync, existsSync, openSync, readFileSync, readSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { defineTransformer } from '@nuxt/content';
import { imageSize } from 'image-size';
import { isMinimarkTree, walkMinimark } from '../../shared/minimark';

// The real width and height of the pictures a document shows, read from the files at build time:
// a page can keep their place before they load (no layout shift), whatever the proportions.
//  - the frontmatter `cover` and `catalogCover` get `coverSize` and `catalogCoverSize`: [width, height];
//  - every :photo of the text gets the props naturalWidth and naturalHeight.
// Runs after image-path-transformer (nuxt.config.ts), which makes the photos of the catalog relative
// to content/. A picture that is not found is left without a size.

const CONTENT_DIR = resolve(process.cwd(), 'content');
const COVERS = ['cover', 'catalogCover'] as const;

const sizes = new Map<string, [number, number] | null>();
const head = Buffer.allocUnsafe(64 * 1024);

const readSize = (path: string): [number, number] | null => {
  if (sizes.has(path)) return sizes.get(path)!;
  let size: [number, number] | null = null;
  try {
    const fd = openSync(path, 'r');
    let length: number;
    try {
      length = readSync(fd, head, 0, head.length, 0);
    } finally {
      closeSync(fd);
    }
    let found;
    try {
      found = imageSize(head.subarray(0, length));
    } catch {
      found = imageSize(readFileSync(path));
    }
    if (found.width && found.height) size = [found.width, found.height];
  } catch {
    size = null;
  }
  sizes.set(path, size);
  return size;
};

const sizeOf = (src: unknown, documentDir: string) => {
  if (typeof src !== 'string' || !src || /^[a-z]+:\/\//i.test(src)) return null;
  const clean = src.split(/[?#]/)[0]!;
  // a photo of a document in catalog/includes/: image-path-transformer made it <locale>/catalog/<src>,
  // which Include.vue corrects on the page; the file is next to the included document
  const own = clean.replace(/^\w+\/catalog\//, '');
  const candidates = clean.startsWith('/')
    ? [join(CONTENT_DIR, clean)]
    : [join(documentDir, clean), join(CONTENT_DIR, clean), join(documentDir, own)];
  const path = candidates.find((candidate) => existsSync(candidate));
  return path ? readSize(path) : null;
};

export default defineTransformer({
  name: 'image-sizes',
  extensions: ['.md'],
  transform(content) {
    // id: <collection>/<path inside content/>
    const relativePath = String(content.id).split('/').slice(1).join('/');
    const documentDir = dirname(join(CONTENT_DIR, relativePath));

    const added: Record<string, [number, number]> = {};
    for (const field of COVERS) {
      const size = sizeOf(content[field], documentDir);
      if (size) added[`${field}Size`] = size;
    }

    if (isMinimarkTree(content.body)) {
      walkMinimark(content.body.value, ([tag, props]) => {
        if (tag !== 'photo' || !props || props.naturalWidth) return;
        const size = sizeOf(props.src, documentDir);
        if (size) {
          props.naturalWidth = size[0];
          props.naturalHeight = size[1];
        }
      });
    }

    return { ...content, ...added };
  },
});

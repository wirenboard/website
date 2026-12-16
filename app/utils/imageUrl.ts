import { getCurrentInstance } from 'vue';

export function useParentTree() {
  const instance = getCurrentInstance();
  const tree = [];

  let parent = instance?.parent;
  while (parent) {
    tree.push(parent.type?.name || 'Anonymous');
    parent = parent.parent;
  }

  return tree;
}

export const getImageUrl = (url?: string) => {
  if (!url) {
    return '';
  }

  const isPublicDirectory = url.startsWith('/img') || url.startsWith('img');

  if (isPublicDirectory) {
    return url;
  }

  const route = useRoute();
  const { locale } = useI18n();
  const parentTree = useParentTree();

  // the dev server opens content pages with a trailing slash (/ru/solutions/x/)
  let folder = route.path.replace(/\/+$/, '').split('/').at(-2);

  if (parentTree.includes('Page')) {
    folder = 'pages';
  } else if (parentTree.includes('Product')) {
    return url;
  } else if (parentTree.includes('Video') || parentTree.includes('VideoEducation')) {
    if (url.startsWith('/ru') || url.startsWith('/en')) {
      return url;
    }
    folder = 'video';
  }

  return `${locale.value}/${folder}/${url}`;
};

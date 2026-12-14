// Document bodies of Nuxt Content 3 are stored as minimark: { type: 'minimark', value: nodes },
// where an element is [tag, props, ...children] and a text node is a string.

export type MinimarkElement = [string, Record<string, any>, ...MinimarkNode[]];
export type MinimarkNode = string | MinimarkElement;

export interface MinimarkTree {
  type: 'minimark';
  value: MinimarkNode[];
}

export const isMinimarkTree = (body: unknown): body is MinimarkTree =>
  !!body && typeof body === 'object' && (body as MinimarkTree).type === 'minimark'
  && Array.isArray((body as MinimarkTree).value);

/** Calls `visit` for every element under `nodes`, depth first. */
export const walkMinimark = (nodes: MinimarkNode[], visit: (element: MinimarkElement) => void) => {
  for (const node of nodes) {
    if (Array.isArray(node)) {
      visit(node);
      walkMinimark(node.slice(2) as MinimarkNode[], visit);
    }
  }
};

export interface MDCElement {
  type: 'element';
  tag: string;
  props: Record<string, any>;
  children: MDCNode[];
}

export type MDCNode = MDCElement | { type: 'text'; value: string };

/** A minimark node as an MDC tree node, the shape Nuxt Content 2 stored. */
export const minimarkToMdc = (node: MinimarkNode): MDCNode => {
  if (typeof node === 'string') {
    return { type: 'text', value: node };
  }
  const [tag, props, ...children] = node;
  return { type: 'element', tag, props: props || {}, children: children.map(minimarkToMdc) };
};

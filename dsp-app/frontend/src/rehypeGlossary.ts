import { visit, SKIP } from 'unist-util-visit';

export interface HastText {
  type: 'text';
  value: string;
}

export interface HastElement {
  type: 'element';
  tagName?: string;
  properties?: {
    className?: string | string[];
    [key: string]: unknown;
  };
  children: HastNode[];
}

export interface HastParent {
  type: string;
  children: HastNode[];
}

export type HastNode = HastText | HastElement | HastParent | { type: string };

const SKIP_TAGS = new Set([
  'code',
  'pre',
  'a',
  'button',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
]);

function isHastElement(node: HastNode): node is HastElement {
  return node.type === 'element';
}

function isHastText(node: HastNode): node is HastText {
  return node.type === 'text' && 'value' in node && typeof node.value === 'string';
}

export function rehypeGlossary(options: { glossary: Record<string, string> }) {
  const { glossary } = options;
  const terms = Object.keys(glossary)
    .filter((t) => t.trim().length > 0)
    .sort((a, b) => b.length - a.length);

  if (terms.length === 0) return () => {};

  const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regexStr = `\\b(${terms.map(escapeRegExp).join('|')})\\b`;
  const regex = new RegExp(regexStr, 'gi');

  return (tree: HastParent) => {
    visit(tree, (node: HastNode, index: number | undefined, parent: HastParent | undefined) => {
      // Skip code blocks, preformatted text, links, buttons, headings, and math equations
      if (isHastElement(node)) {
        const tagName = node.tagName?.toLowerCase() ?? '';
        const rawClass = node.properties?.className;
        const className = Array.isArray(rawClass)
          ? rawClass.join(' ')
          : typeof rawClass === 'string'
            ? rawClass
            : '';

        if (
          SKIP_TAGS.has(tagName) ||
          className.includes('katex') ||
          className.includes('glossary-term')
        ) {
          return SKIP;
        }
      }

      // Process text nodes
      if (isHastText(node) && node.value && index !== undefined && parent) {
        const text = node.value;
        const matches = Array.from(text.matchAll(regex));

        if (matches.length === 0) return;

        const newNodes: Array<HastText | HastElement> = [];
        let lastIndex = 0;

        for (const match of matches) {
          if (match.index === undefined) continue;
          const matchStart = match.index;
          const matchEnd = matchStart + match[0].length;
          const term = match[0];

          if (matchStart > lastIndex) {
            newNodes.push({ type: 'text', value: text.slice(lastIndex, matchStart) });
          }

          // Find exact case-sensitive key from glossary dictionary
          const exactKey = terms.find((t) => t.toLowerCase() === term.toLowerCase()) || term;

          newNodes.push({
            type: 'element',
            tagName: 'span',
            properties: {
              className: [
                'glossary-term',
                'cursor-help',
                'border-b',
                'border-dashed',
                'border-nord-aurora-yellow/70',
                'hover:bg-nord-aurora-yellow/10',
                'rounded',
                'transition-colors',
              ],
              'data-glossary-term': exactKey,
            },
            children: [{ type: 'text', value: term }],
          });

          lastIndex = matchEnd;
        }

        if (lastIndex < text.length) {
          newNodes.push({ type: 'text', value: text.slice(lastIndex) });
        }

        // Replace the original text node with the new nodes
        parent.children.splice(index, 1, ...newNodes);

        // Skip over the newly inserted nodes
        return index + newNodes.length;
      }
    });
  };
}

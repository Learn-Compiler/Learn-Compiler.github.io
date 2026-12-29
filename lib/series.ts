import type { Node, Root, Folder, Item } from 'fumadocs-core/page-tree';
import { source } from './source';

export interface SeriesChapter {
  title: string;
  url: string;
}

export interface SeriesInfo {
  id: string;
  title: string;
  description: string;
  url: string;
  chapters: SeriesChapter[];
}

function collectPages(nodes: Node[], out: SeriesChapter[] = []): SeriesChapter[] {
  for (const node of nodes) {
    if (node.type === 'page') {
      out.push({ title: String(node.name), url: node.url });
    } else if (node.type === 'folder') {
      if (node.index) {
        out.push({ title: String(node.index.name), url: node.index.url });
      }
      collectPages(node.children, out);
    }
  }
  return out;
}

function findRootFolders(nodes: Node[], out: Folder[] = []): Folder[] {
  for (const node of nodes) {
    if (node.type === 'folder') {
      if (node.root) {
        out.push(node);
      } else {
        findRootFolders(node.children, out);
      }
    }
  }
  return out;
}

/**
 * 自动扫描 content/docs/ 下所有在 meta.json 中设置了 "root": true 的目录作为独立教程系列。
 * 以后新增任何教程项目，无需修改首页或 /docs 代码！
 */
export function getAllSeries(): SeriesInfo[] {
  const tree: Root = source.getPageTree();
  const roots = findRootFolders(tree.children);

  return roots.map((folder) => {
    const pages: SeriesChapter[] = [];
    if (folder.index) {
      pages.push({ title: String(folder.index.name), url: folder.index.url });
    }
    collectPages(folder.children, pages);

    // Deduplicate by URL while preserving order
    const seen = new Set<string>();
    const uniquePages = pages.filter((p) => {
      if (seen.has(p.url)) return false;
      seen.add(p.url);
      return true;
    });

    const firstUrl = folder.index?.url ?? uniquePages[0]?.url ?? '/docs';
    return {
      id: firstUrl,
      title: String(folder.name),
      description: folder.description ? String(folder.description) : '',
      url: firstUrl,
      chapters: uniquePages,
    };
  });
}

export function getTotalDocPages(): number {
  return source.getPages().length;
}

/** Breadcrumb trail for the BreadcrumbList JSON-LD in SEO.astro */
import { siteConfig } from '@/config';

export interface Breadcrumb {
  /** Short page name, e.g. "About" */
  name: string;
  /** Root-relative URL with a trailing slash, e.g. /features/pipelines/ */
  path: string;
}

/** Hub pages that aren't in the header navigation but still belong in the trail, e.g. ['/blog/', 'Blog'] */
const hubLabels: [string, string][] = [];

/** Short page names from the header navigation (plus `hubLabels`), by path ('/about/' -> 'About') */
const navLabels = new Map<string, string>([
  ...siteConfig.navigation.header.main.flatMap((item) => [
    ...(item.href ? [[item.href, item.label] as const] : []),
    ...(item.children ?? []).map((child) => [child.href, child.label] as const),
  ]),
  ...hubLabels,
]);

/**
 * Trail from the home page to `pathname`: Home, each parent folder, then the page itself. Names come from
 * the header navigation, and a parent folder that isn't in it is left out. The current page uses `name` if
 * given (a short name for a page outside the navigation), then its navigation label, then `title`. A
 * root-level page that belongs under a hub passes that hub as `parent`. The home page gets an empty trail:
 * a single "Home" item says nothing.
 */
export function getBreadcrumbs(pathname: string, title: string, parent?: string, name?: string): Breadcrumb[] {
  const path = pathname.endsWith('/') ? pathname : `${pathname}/`;
  if (path === '/') return [];

  const segments = path.split('/').filter(Boolean);
  const folders = segments.slice(0, -1).map((_, i) => `/${segments.slice(0, i + 1).join('/')}/`);
  const parents = parent ? [parent, ...folders] : folders;

  return [
    { name: 'Home', path: '/' },
    ...parents.flatMap((p) => {
      const name = navLabels.get(p);
      return name ? [{ name, path: p }] : [];
    }),
    { name: name ?? navLabels.get(path) ?? title, path },
  ];
}

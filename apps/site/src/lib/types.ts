/**
 * Types
 *
 * @description
 * TypeScript interfaces used across the site configuration.
 */

/** Link in a navigation menu */
export interface NavigationItem {
  label: string;
  href: string;
}

/** Header link; an item with `children` opens a dropdown */
export interface HeaderNavItem {
  label: string;
  href?: string;
  children?: NavigationItem[];
}

/** Button on the right of the header */
export interface NavigationCTA {
  label: string;
  href: string;
  /** `primary` is a Small primary button, `ghost` a plain text link */
  variant: 'primary' | 'ghost';
}

export interface HeaderNavigation {
  main: HeaderNavItem[];
  cta: NavigationCTA[];
}

export interface FooterColumn {
  title: string;
  links: NavigationItem[];
}

export interface Navigation {
  header: HeaderNavigation;
  footer: FooterColumn[];
}

/** Social profiles; a profile without a URL is left out of the structured data */
export interface SocialLinks {
  linkedin?: string;
  facebook?: string;
  youtube?: string;
  x?: string;
}

export interface SiteConfig {
  name: string;
  description: string;
  url: string;
  author: string;
  /** Web app: sign in and sign up */
  appUrl: string;
  /** Default Open Graph image (1200x630) */
  ogImage: ImageMetadata;
  legalName: string;
  social: SocialLinks;
  navigation: Navigation;
}

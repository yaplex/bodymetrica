/**
 * Configuration Index
 *
 * @description
 * Central export point for all site configuration.
 * Import from '@/config' to access the merged siteConfig object.
 */

import { name, description, url, author, appUrl, ogImage, legalName, social } from './site';
import { navigation } from './navigation';

import type { SiteConfig } from '@/lib/types';

/** Merged site configuration object */
export const siteConfig: SiteConfig = {
  name,
  description,
  url,
  author,
  appUrl,
  ogImage,
  legalName,
  social,
  navigation,
};

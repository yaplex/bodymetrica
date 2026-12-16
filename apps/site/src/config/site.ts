/**
 * Site Configuration
 *
 * @description
 * Core site metadata and branding settings.
 */

import type { SocialLinks } from '@/lib/types';
import socialCardImage from '@/assets/brand/social/og-image-1200x630.png';

/** Product name, displayed in header, footer, and meta tags */
export const name = 'BodyMetrica';

/** Site description for SEO and meta tags */
export const description = 'BodyMetrica is a free web app for tracking your body weight and blood pressure.';

/** Production URL of the site (used for sitemap, canonical URLs) */
export const url = 'https://bodymetrica.com';

/** Author name for meta tags */
export const author = 'BodyMetrica';

/** The web app: sign in and sign up */
export const appUrl = 'https://app.bodymetrica.com/';

/** Default Open Graph image (1200x630, for summary_large_image cards) */
export const ogImage = socialCardImage;

/** Shown in the footer copyright and the Organization structured data */
export const legalName = 'BodyMetrica';

/** Social profiles for `sameAs` in the Organization structured data. Add them as they are created. */
export const social: SocialLinks = {};

/**
 * Navigation Configuration
 *
 * @description
 * Links for the header and footer. Add pages (About, Contact) here as they are built.
 */

import type { Navigation } from '@/lib/types';
import { appUrl } from './site';

export const navigation: Navigation = {
  /**
   * Header Navigation
   * - main: Primary navigation links (an item with `children` is a dropdown)
   * - cta: Links and buttons on the right
   */
  header: {
    main: [],
    cta: [
      { label: 'Sign in', href: appUrl, variant: 'ghost' },
      { label: 'Get started free', href: appUrl, variant: 'primary' },
    ],
  },

  /**
   * Footer Navigation
   * Link columns shown in the footer
   */
  footer: [
    {
      title: 'BodyMetrica',
      links: [
        { label: 'Home', href: '/' },
        { label: 'Sign in', href: appUrl },
        { label: 'Get started free', href: appUrl },
      ],
    },
  ],
};

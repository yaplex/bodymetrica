import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName = 'home' | 'scale' | 'heart' | 'settings' | 'plus' | 'minus' | 'close' | 'sign-out' | 'alert' | 'camera' | 'image';

/** Decorative stroke icon. It takes the color of the surrounding text; size it with a class (`size-6`). */
@Component({
    selector: 'app-icon',
    host: { class: 'inline-block shrink-0', 'aria-hidden': 'true' },
    template: `
      <svg class="block size-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round">
        @switch (name()) {
          @case ('home') { <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /> }
          @case ('scale') { <rect x="3" y="3" width="18" height="18" rx="4" /><path d="M7.5 10a6.4 6.4 0 0 1 9 0l-2.6 3h-3.8z" /> }
          @case ('heart') { <path d="M19.5 12.6 12 20l-7.5-7.4a5 5 0 0 1 7.5-6.6 5 5 0 0 1 7.5 6.6" /><path d="M3.5 12H9l1.5-3 3 5 1.2-2h5.8" /> }
          @case ('settings') { <path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="3" /><circle cx="8" cy="17" r="3" /> }
          @case ('plus') { <path d="M12 5v14M5 12h14" /> }
          @case ('minus') { <path d="M5 12h14" /> }
          @case ('close') { <path d="M6 6l12 12M18 6 6 18" /> }
          @case ('sign-out') { <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /> }
          @case ('camera') { <path d="M4 7h3.5L9 4.5h6L16.5 7H20a1 1 0 0 1 1 1v10.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" /><circle cx="12" cy="13" r="3.5" /> }
          @case ('image') { <rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="m4 18 5-5 3.5 3.5L16 13l5 5" /> }
          @case ('alert') { <circle cx="12" cy="12" r="9" /><path d="M12 8v4.5M12 16h.01" /> }
        }
      </svg>`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class IconComponent {
  readonly name = input.required<IconName>();
}

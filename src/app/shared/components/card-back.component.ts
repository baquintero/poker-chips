import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Decorative face-down playing card. Purely visual — we don't track real
 * card values; this just signals "this player has a hand".
 */
@Component({
  selector: 'app-card-back',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      [attr.width]="width()"
      [attr.height]="height()"
      viewBox="0 0 28 40"
      class="block"
      [style.transform]="'rotate(' + tilt() + 'deg)'"
      style="filter: drop-shadow(0 2px 3px rgba(0,0,0,.55));"
    >
      <defs>
        <linearGradient [attr.id]="gid()" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#b91c1c" />
          <stop offset="100%" stop-color="#7f1d1d" />
        </linearGradient>
        <pattern [attr.id]="pid()" x="0" y="0" width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M 0 4 L 4 0" stroke="#d4af37" stroke-width="0.4" opacity="0.55" />
          <path d="M -1 1 L 1 -1" stroke="#d4af37" stroke-width="0.4" opacity="0.55" />
          <path d="M 3 5 L 5 3" stroke="#d4af37" stroke-width="0.4" opacity="0.55" />
        </pattern>
      </defs>

      <!-- card body -->
      <rect x="1" y="1" width="26" height="38" rx="3" ry="3" fill="#fafafa" stroke="#0b0b0d" stroke-width="0.6" />
      <rect x="2.5" y="2.5" width="23" height="35" rx="2" ry="2" [attr.fill]="'url(#' + gid() + ')'" />
      <rect x="2.5" y="2.5" width="23" height="35" rx="2" ry="2" [attr.fill]="'url(#' + pid() + ')'" />
      <!-- center medallion -->
      <circle cx="14" cy="20" r="5.5" fill="none" stroke="#d4af37" stroke-width="0.7" opacity="0.85" />
      <circle cx="14" cy="20" r="2.6" fill="#d4af37" opacity="0.85" />
      <!-- corner accents -->
      <circle cx="5" cy="6" r="1" fill="#d4af37" opacity="0.6" />
      <circle cx="23" cy="34" r="1" fill="#d4af37" opacity="0.6" />
    </svg>
  `,
})
export class CardBackComponent {
  size = input<number>(20);
  tilt = input<number>(0);

  protected width = computed(() => this.size());
  protected height = computed(() => Math.round(this.size() * 1.42));
  protected gid = computed(() => 'cbg-' + Math.random().toString(36).slice(2, 8));
  protected pid = computed(() => 'cbp-' + Math.random().toString(36).slice(2, 8));
}

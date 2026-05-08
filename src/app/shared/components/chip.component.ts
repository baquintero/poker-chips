import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

interface ChipStyle {
  body: string;
  ring: string;
  edge: string;
  text: string;
}

const DENOMS: { value: number; style: ChipStyle }[] = [
  { value: 500, style: { body: '#d4af37', ring: '#7a5f12', edge: '#fde58a', text: '#0b0b0d' } },
  { value: 100, style: { body: '#0b0b0d', ring: '#1f2937', edge: '#374151', text: '#f8fafc' } },
  { value: 25,  style: { body: '#0f7a47', ring: '#073d24', edge: '#22c55e', text: '#fafafa' } },
  { value: 10,  style: { body: '#1d4ed8', ring: '#0c2c75', edge: '#3b82f6', text: '#fafafa' } },
  { value: 5,   style: { body: '#dc2626', ring: '#7f1d1d', edge: '#fb7185', text: '#fafafa' } },
  { value: 1,   style: { body: '#f8fafc', ring: '#9ca3af', edge: '#cbd5e1', text: '#0b0b0d' } },
];

function styleFor(v: number): ChipStyle {
  for (const d of DENOMS) if (v >= d.value) return d.style;
  return DENOMS[DENOMS.length - 1].style;
}

@Component({
  selector: 'app-chip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 100 100"
      class="block select-none drop-shadow-[0_4px_6px_rgba(0,0,0,0.55)]"
    >
      <defs>
        <radialGradient [attr.id]="gradId()" cx="50%" cy="40%" r="60%">
          <stop offset="0%" [attr.stop-color]="lighten(s().body, 0.25)" />
          <stop offset="65%" [attr.stop-color]="s().body" />
          <stop offset="100%" [attr.stop-color]="darken(s().body, 0.35)" />
        </radialGradient>
      </defs>

      <!-- outer ring (striped edge) -->
      <circle cx="50" cy="50" r="48" [attr.fill]="s().ring" />
      @for (deg of stripes; track deg) {
        <rect
          [attr.x]="46"
          [attr.y]="2"
          width="8"
          height="14"
          [attr.fill]="s().edge"
          [attr.transform]="'rotate(' + deg + ' 50 50)'"
          rx="1.5"
        />
      }

      <!-- chip body -->
      <circle cx="50" cy="50" r="38" [attr.fill]="'url(#' + gradId() + ')'" />
      <circle cx="50" cy="50" r="38" fill="none" stroke="rgba(0,0,0,0.25)" stroke-width="1" />

      <!-- inner ring -->
      <circle
        cx="50" cy="50" r="30" fill="none"
        [attr.stroke]="s().edge" stroke-width="1.4" stroke-dasharray="2 3" opacity="0.6"
      />

      @if (showLabel()) {
        <text
          x="50" y="55"
          text-anchor="middle"
          font-family="Playfair Display, serif"
          font-weight="800"
          [attr.font-size]="labelSize()"
          [attr.fill]="s().text"
        >{{ valueLabel() }}</text>
      }

      <!-- top gloss -->
      <ellipse cx="50" cy="34" rx="22" ry="8" fill="rgba(255,255,255,0.18)" />
    </svg>
  `,
})
export class ChipComponent {
  value = input<number>(1);
  size = input<number>(48);
  showLabel = input<boolean>(true);

  protected readonly stripes = [0, 45, 90, 135, 180, 225, 270, 315];

  protected s = computed(() => styleFor(this.value()));
  protected gradId = computed(() => 'chip-grad-' + Math.random().toString(36).slice(2, 8));

  protected labelSize = computed(() => {
    const len = this.valueLabel().length;
    if (len <= 2) return 28;
    if (len <= 3) return 22;
    if (len <= 4) return 18;
    return 14;
  });

  protected valueLabel = computed(() => {
    const v = this.value();
    if (v >= 1000) return Math.round(v / 1000) + 'K';
    return String(v);
  });

  protected lighten(hex: string, pct: number): string {
    return mix(hex, '#ffffff', pct);
  }
  protected darken(hex: string, pct: number): string {
    return mix(hex, '#000000', pct);
  }
}

function mix(hex: string, target: string, pct: number): string {
  const a = parseHex(hex);
  const b = parseHex(target);
  const r = Math.round(a.r + (b.r - a.r) * pct);
  const g = Math.round(a.g + (b.g - a.g) * pct);
  const bl = Math.round(a.b + (b.b - a.b) * pct);
  return `rgb(${r}, ${g}, ${bl})`;
}
function parseHex(h: string) {
  const s = h.replace('#', '');
  return {
    r: parseInt(s.substring(0, 2), 16),
    g: parseInt(s.substring(2, 4), 16),
    b: parseInt(s.substring(4, 6), 16),
  };
}

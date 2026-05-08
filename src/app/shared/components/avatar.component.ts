import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const COLORS = [
  '#dc2626', '#1d4ed8', '#0f7a47', '#d4af37', '#7c3aed',
  '#db2777', '#0891b2', '#ea580c', '#16a34a', '#9333ea',
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

@Component({
  selector: 'app-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 100 100"
      class="block"
    >
      <defs>
        <radialGradient [attr.id]="gid()" cx="50%" cy="38%" r="65%">
          <stop offset="0%" stop-color="#fff7d6" stop-opacity="0.85" />
          <stop offset="55%" [attr.stop-color]="color()" />
          <stop offset="100%" [attr.stop-color]="darken(color())" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill="#0b0b0d" />
      <circle cx="50" cy="50" r="44" [attr.fill]="'url(#' + gid() + ')'" />
      <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(0,0,0,0.4)" stroke-width="1" />
      <circle cx="50" cy="50" r="36" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1" stroke-dasharray="3 4" />
      <text
        x="50" y="58"
        text-anchor="middle"
        font-family="Playfair Display, serif"
        font-weight="800"
        font-size="34"
        fill="#0b0b0d"
        opacity="0.85"
      >{{ initials() }}</text>
    </svg>
  `,
})
export class AvatarComponent {
  name = input<string>('');
  size = input<number>(56);

  protected initials = computed(() => {
    const parts = this.name().trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  });

  protected color = computed(() => COLORS[hash(this.name() || '?') % COLORS.length]);
  protected gid = computed(() => 'av-grad-' + Math.random().toString(36).slice(2, 8));

  protected darken(hex: string): string {
    const s = hex.replace('#', '');
    const r = Math.max(0, Math.round(parseInt(s.substring(0, 2), 16) * 0.55));
    const g = Math.max(0, Math.round(parseInt(s.substring(2, 4), 16) * 0.55));
    const b = Math.max(0, Math.round(parseInt(s.substring(4, 6), 16) * 0.55));
    return `rgb(${r}, ${g}, ${b})`;
  }
}

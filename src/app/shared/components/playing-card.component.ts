import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

const SUIT_SYMBOLS: Record<Suit, string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
};

/** Face-up playing card (value + suit). Decorative — used in the hand guide. */
@Component({
  selector: 'app-playing-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      [attr.width]="width()"
      [attr.height]="height()"
      viewBox="0 0 28 40"
      class="block"
      style="filter: drop-shadow(0 2px 3px rgba(0,0,0,.45));"
    >
      <rect x="1" y="1" width="26" height="38" rx="3" ry="3" fill="#fafafa" stroke="#0b0b0d" stroke-width="0.6" />
      <text x="3.5" y="9" font-family="Inter, sans-serif" font-weight="800" font-size="7" [attr.fill]="color()">{{ rank() }}</text>
      <text x="3.5" y="15" font-size="6" [attr.fill]="color()">{{ symbol() }}</text>
      <text x="14" y="27" text-anchor="middle" font-size="15" [attr.fill]="color()" font-weight="700">{{ symbol() }}</text>
      <g [attr.transform]="'rotate(180 24.5 31)'">
        <text x="24.5" y="31" text-anchor="end" font-family="Inter, sans-serif" font-weight="800" font-size="7" [attr.fill]="color()">{{ rank() }}</text>
        <text x="24.5" y="37" text-anchor="end" font-size="6" [attr.fill]="color()">{{ symbol() }}</text>
      </g>
    </svg>
  `,
})
export class PlayingCardComponent {
  rank = input.required<Rank>();
  suit = input.required<Suit>();
  size = input<number>(28);

  protected width = computed(() => this.size());
  protected height = computed(() => Math.round(this.size() * 1.42));
  protected symbol = computed(() => SUIT_SYMBOLS[this.suit()]);
  protected color = computed(() =>
    this.suit() === 'hearts' || this.suit() === 'diamonds' ? '#dc2626' : '#0b0b0d'
  );
}

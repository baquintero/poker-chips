import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ChipComponent } from './chip.component';

/**
 * Visual chip stack: picks denominations that visually represent `value` —
 * the stack grows TALLER and uses BIGGER denominations as the bet grows,
 * so a 25-bet looks small and a 500-bet looks like a tower.
 */
@Component({
  selector: 'app-chip-stack',
  standalone: true,
  imports: [ChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative inline-block" [style.width.px]="size()" [style.height.px]="stackHeight()">
      @for (chip of chips(); track $index) {
        <div
          class="absolute left-0"
          [style.bottom.px]="$index * offsetPx()"
          [style.zIndex]="$index"
        >
          <app-chip [value]="chip" [size]="size()" [showLabel]="$index === chips().length - 1" />
        </div>
      }
    </div>
  `,
})
export class ChipStackComponent {
  value = input<number>(0);
  size = input<number>(40);
  /** Hard cap on chips displayed. Default 8 — enough for a tall tower. */
  maxChips = input<number>(8);

  protected chips = computed(() => buildStack(this.value(), this.maxChips()));
  protected offsetPx = computed(() => Math.max(4, Math.round(this.size() * 0.18)));
  protected stackHeight = computed(() => this.size() + (this.chips().length - 1) * this.offsetPx());
}

const DENOMS = [500, 100, 25, 10, 5, 1];

/**
 * Picks chips so that:
 *   - the stack count grows with the magnitude of `value` (log-scaled, capped at `max`),
 *   - the chip denomination scales with `value` (small bets → small chips, big bets → big chips),
 *   - chip values still sum exactly to `value` (greedy fill with smaller denoms).
 */
function buildStack(value: number, max: number): number[] {
  if (value <= 0) return [1];

  // Target count grows ~log10 of value. ceil(log10(value+1) * 2.4) gives:
  //   5 → 2, 25 → 4, 100 → 5, 250 → 6, 500 → 7, 1000+ → 8.
  const target = Math.min(max, Math.max(1, Math.ceil(Math.log10(value + 1) * 2.4)));

  // Pick the largest denomination whose value/target chips would fit.
  const ideal = value / target;
  let preferred = DENOMS[DENOMS.length - 1];
  for (const d of DENOMS) {
    if (d <= ideal) {
      preferred = d;
      break;
    }
  }

  const picked: number[] = [];
  let remaining = value;
  // Stack chips of the preferred denomination first.
  while (remaining >= preferred && picked.length < max) {
    picked.push(preferred);
    remaining -= preferred;
  }
  // Fill the leftover with smaller denominations until exact (or out of room).
  if (remaining > 0 && picked.length < max) {
    for (const d of DENOMS) {
      if (d >= preferred) continue;
      while (remaining >= d && picked.length < max) {
        picked.push(d);
        remaining -= d;
      }
    }
  }
  if (picked.length === 0) picked.push(1);
  return picked.reverse();
}

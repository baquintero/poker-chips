import { ChangeDetectionStrategy, Component, EventEmitter, Output } from '@angular/core';
import { ModalComponent } from './modal.component';
import { PlayingCardComponent, Rank, Suit } from './playing-card.component';

interface HandExample {
  name: string;
  english: string;
  description: string;
  cards: { rank: Rank; suit: Suit }[];
}

const HANDS: HandExample[] = [
  {
    name: 'Escalera Real',
    english: 'Royal Flush',
    description: 'A, K, Q, J, 10 del mismo palo. La mano más alta posible.',
    cards: [
      { rank: 'A', suit: 'spades' },
      { rank: 'K', suit: 'spades' },
      { rank: 'Q', suit: 'spades' },
      { rank: 'J', suit: 'spades' },
      { rank: '10', suit: 'spades' },
    ],
  },
  {
    name: 'Escalera de Color',
    english: 'Straight Flush',
    description: 'Cinco cartas consecutivas del mismo palo.',
    cards: [
      { rank: '9', suit: 'hearts' },
      { rank: '8', suit: 'hearts' },
      { rank: '7', suit: 'hearts' },
      { rank: '6', suit: 'hearts' },
      { rank: '5', suit: 'hearts' },
    ],
  },
  {
    name: 'Póker',
    english: 'Four of a Kind',
    description: 'Cuatro cartas del mismo valor.',
    cards: [
      { rank: 'K', suit: 'spades' },
      { rank: 'K', suit: 'hearts' },
      { rank: 'K', suit: 'diamonds' },
      { rank: 'K', suit: 'clubs' },
      { rank: '2', suit: 'spades' },
    ],
  },
  {
    name: 'Full House',
    english: 'Full House',
    description: 'Trío + pareja. Tres del mismo valor más dos del mismo valor.',
    cards: [
      { rank: 'J', suit: 'spades' },
      { rank: 'J', suit: 'hearts' },
      { rank: 'J', suit: 'diamonds' },
      { rank: '4', suit: 'spades' },
      { rank: '4', suit: 'hearts' },
    ],
  },
  {
    name: 'Color',
    english: 'Flush',
    description: 'Cinco cartas del mismo palo, no consecutivas.',
    cards: [
      { rank: 'A', suit: 'clubs' },
      { rank: 'J', suit: 'clubs' },
      { rank: '8', suit: 'clubs' },
      { rank: '6', suit: 'clubs' },
      { rank: '3', suit: 'clubs' },
    ],
  },
  {
    name: 'Escalera',
    english: 'Straight',
    description: 'Cinco cartas consecutivas, palos mezclados.',
    cards: [
      { rank: '10', suit: 'spades' },
      { rank: '9', suit: 'hearts' },
      { rank: '8', suit: 'diamonds' },
      { rank: '7', suit: 'clubs' },
      { rank: '6', suit: 'spades' },
    ],
  },
  {
    name: 'Trío',
    english: 'Three of a Kind',
    description: 'Tres cartas del mismo valor.',
    cards: [
      { rank: 'Q', suit: 'spades' },
      { rank: 'Q', suit: 'hearts' },
      { rank: 'Q', suit: 'diamonds' },
      { rank: '7', suit: 'clubs' },
      { rank: '2', suit: 'spades' },
    ],
  },
  {
    name: 'Doble Pareja',
    english: 'Two Pair',
    description: 'Dos parejas distintas.',
    cards: [
      { rank: 'A', suit: 'spades' },
      { rank: 'A', suit: 'hearts' },
      { rank: '8', suit: 'clubs' },
      { rank: '8', suit: 'diamonds' },
      { rank: '3', suit: 'spades' },
    ],
  },
  {
    name: 'Pareja',
    english: 'One Pair',
    description: 'Dos cartas del mismo valor.',
    cards: [
      { rank: '10', suit: 'spades' },
      { rank: '10', suit: 'hearts' },
      { rank: 'K', suit: 'clubs' },
      { rank: '5', suit: 'diamonds' },
      { rank: '2', suit: 'spades' },
    ],
  },
  {
    name: 'Carta Alta',
    english: 'High Card',
    description: 'Ninguna combinación. Gana la carta más alta.',
    cards: [
      { rank: 'A', suit: 'spades' },
      { rank: 'J', suit: 'hearts' },
      { rank: '8', suit: 'clubs' },
      { rank: '5', suit: 'diamonds' },
      { rank: '3', suit: 'spades' },
    ],
  },
];

@Component({
  selector: 'app-poker-hands-guide',
  standalone: true,
  imports: [ModalComponent, PlayingCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal title="Guía de manos" (closed)="closed.emit()">
      <p class="text-xs text-zinc-400 mb-4">
        Manos de Texas Hold'em ordenadas <span class="text-amber-300">de la mejor a la peor</span>:
      </p>
      <div class="flex flex-col gap-3 max-h-[68vh] overflow-y-auto pr-1 scroll-hide">
        @for (hand of hands; track hand.name; let i = $index) {
          <div class="ink-card p-3 border border-amber-400/20">
            <div class="flex items-baseline gap-2 mb-1">
              <span class="font-display text-amber-300/70 text-base w-6 text-center">{{ i + 1 }}</span>
              <h3 class="font-display gold-text text-base flex-1">
                {{ hand.name }}
                <span class="text-xs text-zinc-500 font-body normal-case ml-1">· {{ hand.english }}</span>
              </h3>
            </div>
            <p class="text-[11px] text-zinc-400 mb-2.5 leading-snug pl-8">{{ hand.description }}</p>
            <div class="flex gap-1 justify-center">
              @for (c of hand.cards; track $index) {
                <app-playing-card [rank]="c.rank" [suit]="c.suit" [size]="34" />
              }
            </div>
          </div>
        }
      </div>
    </app-modal>
  `,
})
export class PokerHandsGuideComponent {
  @Output() closed = new EventEmitter<void>();
  protected hands = HANDS;
}

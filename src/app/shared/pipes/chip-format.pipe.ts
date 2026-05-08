import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'chipFormat', standalone: true })
export class ChipFormatPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value == null) return '0';
    if (value >= 1_000_000) return (value / 1_000_000).toFixed(value % 1_000_000 ? 1 : 0) + 'M';
    if (value >= 10_000) return (value / 1_000).toFixed(value % 1_000 ? 1 : 0) + 'K';
    return new Intl.NumberFormat('es-ES').format(value);
  }
}

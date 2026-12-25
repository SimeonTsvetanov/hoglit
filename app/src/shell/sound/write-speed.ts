// How a speed is written.

/** Writes a speed: "1.25×", in Bulgarian "1,25×". */
export function writeSpeed(speed: number, language: string): string {
  return `${new Intl.NumberFormat(language, { maximumFractionDigits: 2 }).format(speed)}×`;
}

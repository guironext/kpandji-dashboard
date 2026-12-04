const UNITS = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf"];
const TEENS = ["dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const TENS = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante", "soixante", "quatre-vingt", "quatre-vingt"];

function underHundred(num: number): string {
  if (num < 10) return UNITS[num];
  if (num < 20) return TEENS[num - 10];
  const ten = Math.floor(num / 10);
  const unit = num % 10;
  if (ten === 7 || ten === 9) {
    return `${TENS[ten]}-${unit === 1 && ten === 7 ? "et-" : ""}${TEENS[unit]}`;
  }
  if (unit === 0) return ten === 8 ? "quatre-vingts" : TENS[ten];
  if (unit === 1 && ten !== 8) return `${TENS[ten]}-et-un`;
  return `${TENS[ten]}-${UNITS[unit]}`;
}

function underThousand(num: number): string {
  if (num < 100) return underHundred(num);
  const hundred = Math.floor(num / 100);
  const rest = num % 100;
  const prefix = hundred > 1 ? `${UNITS[hundred]} cent` : "cent";
  const plural = hundred > 1 && rest === 0 ? "s" : "";
  return `${prefix}${plural}${rest ? ` ${underHundred(rest)}` : ""}`;
}

export function numberToFrench(num: number): string {
  const value = Math.round(Math.abs(num));
  if (value === 0) return "zéro";
  if (value < 1000) return underThousand(value);
  if (value < 1_000_000) {
    const thousand = Math.floor(value / 1000);
    const rest = value % 1000;
    const prefix = thousand === 1 ? "mille" : `${underThousand(thousand)} mille`;
    return rest ? `${prefix} ${underThousand(rest)}` : prefix;
  }
  if (value < 1_000_000_000) {
    const million = Math.floor(value / 1_000_000);
    const rest = value % 1_000_000;
    const prefix = `${numberToFrench(million)} million${million > 1 ? "s" : ""}`;
    return rest ? `${prefix} ${numberToFrench(rest)}` : prefix;
  }
  const milliard = Math.floor(value / 1_000_000_000);
  const rest = value % 1_000_000_000;
  const prefix = `${numberToFrench(milliard)} milliard${milliard > 1 ? "s" : ""}`;
  return rest ? `${prefix} ${numberToFrench(rest)}` : prefix;
}

export function montantEnLettres(amount: number): string {
  return `${numberToFrench(amount)} francs CFA`;
}

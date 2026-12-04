const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const usdSigned = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
  signDisplay: 'exceptZero',
});

const plain = new Intl.NumberFormat('en-US');

export function money(value: number | null): string {
  return value === null ? 'n/a' : usd.format(Math.round(value));
}

export function moneySigned(value: number | null): string {
  return value === null ? 'n/a' : usdSigned.format(Math.round(value));
}

export function pct(value: number | null, digits = 1): string {
  return value === null ? 'n/a' : `${value.toFixed(digits)}%`;
}

export function count(value: number): string {
  return plain.format(value);
}

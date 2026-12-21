export const longDate = (
  date: string | number | Date,
  locale: string,
  { month = 'long', timeZone = 'UTC' }: { month?: 'long' | 'short'; timeZone?: string } = {},
) => {
  const value = new Date(date);
  if (locale === 'ru') {
    // without the " г." that Intl adds after the year
    const parts = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', year: 'numeric', timeZone })
      .formatToParts(value);
    const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
    return `${part('day')} ${part('month')} ${part('year')}`;
  }
  return new Intl.DateTimeFormat('en-US', { day: 'numeric', month, year: 'numeric', timeZone }).format(value);
};

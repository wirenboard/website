import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);

export const newsMoment = (date: number) => dayjs.unix(date).utcOffset(180);

export const newsDate = (date: number, locale: string) => {
  const moment = newsMoment(date);
  return {
    iso: moment.format(),
    text: longDate(date * 1000, locale, { timeZone: 'Europe/Moscow' }),
  };
};

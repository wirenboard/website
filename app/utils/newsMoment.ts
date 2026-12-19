import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import 'dayjs/locale/ru';

dayjs.extend(utc);

// Moscow time, so that the server and the browser show the same day.
export const newsMoment = (date: number) => dayjs.unix(date).utcOffset(180);

export const newsDate = (date: number, locale: string) => {
  const moment = newsMoment(date);
  return {
    iso: moment.format(),
    text: locale === 'ru' ? moment.locale('ru').format('D MMMM YYYY') : moment.format('MMMM D, YYYY'),
  };
};

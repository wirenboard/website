import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);

// Moscow time, so that the server and the browser show the same day.
export const newsMoment = (date: number) => dayjs.unix(date).utcOffset(180);

// All business dates are Indian time (IST, UTC+5:30), whatever the browser's time zone is.
const IST = 'Asia/Kolkata';
const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit' });
const dateFmt = new Intl.DateTimeFormat('en-IN', { timeZone: IST, day: '2-digit', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('en-IN', { timeZone: IST, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });

export const istDate = (d = new Date()) => ymd.format(new Date(d)); // "2026-12-09"
export const addDays = (date, n) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
export const formatDateIST = (iso) => dateFmt.format(new Date(iso));
export const formatDateTimeIST = (iso) => dateTimeFmt.format(new Date(iso));

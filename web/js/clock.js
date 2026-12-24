// One clock for the whole shop: the real date and time in India, read when it is needed. Nothing on the site keeps its own "today".
const Z = { timeZone: 'Asia/Kolkata' }, P2 = n => String(n).padStart(2, '0');
export const todayIST = (d = new Date()) => d.toLocaleDateString('en-CA', Z);                                        // 2026-12-25
export const timeIST = (d = new Date()) => d.toLocaleTimeString('en-GB', { ...Z, hour: '2-digit', minute: '2-digit' }); // 09:05
export const addDays = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const longDay = (day, lang = 'en-IN') => new Date(day + 'T12:00:00+05:30').toLocaleDateString(lang, { ...Z, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const mins = t => +t.slice(0, 2) * 60 + +t.slice(3), clock = m => `${P2(Math.floor(m / 60))}:${P2(Math.floor(m % 60))}`;
// The sample shop's day runs 07:30 to 20:15. Opened earlier than that, the same day is fitted into the hours already gone, so nothing on screen has a time that has not come yet.
export function soFar(t, now = timeIST()) { const A = 450, Z_ = 1215, n = mins(now); if (n >= Z_) return t; const from = Math.min(A, n * .6), to = Math.max(from, n - 1); return clock(from + (Math.max(A, Math.min(Z_, mins(t))) - A) / (Z_ - A) * (to - from)); }
// 12-digit UPI refs start with the last digit of the year and the day of the year; the sample ones follow the real date too
export function upiRef(day, tail) { return day[3] + String(Math.round((Date.parse(day) - Date.parse(day.slice(0, 4) + '-01-01')) / 864e5) + 1).padStart(3, '0') + tail; }
export const inDaysText = n => n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;
// each minute: f(isNewDay)
export function onMinute(f) { let day = todayIST(), last = timeIST(); const go = () => { const t = timeIST(), d = todayIST(); if (t === last && d === day) return; const n = d !== day; last = t; day = d; f(n); }; setInterval(go, 5000); addEventListener('visibilitychange', go); }

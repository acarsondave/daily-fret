// Whether this is the first look at the app today, which gates the once-a-day motion (figures counting
// up, streak cell popping). Computed once per page load so every caller agrees. If storage is
// unavailable (private mode) the answer is yes.

const KEY = 'daily-fret-last-seen';

let answer: boolean | null = null;

export function isFirstViewToday(today: string): boolean {
  if (answer !== null) return answer;
  let seen: string | null = null;
  try {
    seen = localStorage.getItem(KEY);
    localStorage.setItem(KEY, today);
  } catch {
    /* storage disabled; treat it as a first view and move on */
  }
  answer = seen !== today;
  return answer;
}

/** Test seam. Nothing in the app calls this. */
export function forgetFirstView(): void {
  answer = null;
}

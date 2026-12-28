import { APP_RUNS } from './first-words';

// The first import of src/app/main.tsx, so the page is told before the other
// modules of its file run, which holds it for a while on a slow phone.
document.dispatchEvent(new Event(APP_RUNS));

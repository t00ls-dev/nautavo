import dialogs from '../dialogs/print.html?raw';
import { putDialogs } from '../dialogs/put-dialogs';

putDialogs(dialogs);
export { setupPrint } from '../../print-ui';
// Asked for as this part is imported (src/app/whole-part.ts).
export { default as style } from '../../print.css?url';

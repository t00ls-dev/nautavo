import dialogs from 'virtual:dialogs/print';
import { putDialogs } from '../dialogs';

putDialogs(dialogs);
export { setupPrint } from '../../../src/print-ui';
// Asked for as this part is imported (react/app/whole-part.ts).
export { default as style } from '../../../src/print.css?url';

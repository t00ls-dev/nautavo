import dialogs from 'virtual:dialogs/navigation';
import { putDialogs } from '../dialogs';

putDialogs(dialogs);
export { setupNavigation } from '../../../src/navigation-ui';
// Asked for as this part is imported (react/app/whole-part.ts).
export { default as style } from '../../../src/navigation.css?url';

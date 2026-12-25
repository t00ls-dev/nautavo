import dialogs from '../dialogs/navigation.html?raw';
import { putDialogs } from '../dialogs/put-dialogs';

putDialogs(dialogs);
export { setupNavigation } from '../../navigation-ui';
// Asked for as this part is imported (src/app/whole-part.ts).
export { default as style } from '../../navigation.css?url';

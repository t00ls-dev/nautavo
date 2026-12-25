import dialogs from '../dialogs/areas.html?raw';
import { AccountArea } from '../AccountArea';
import { putDialogs } from '../dialogs/put-dialogs';
import { PageArea } from '../PageArea';
import { SavedArea } from '../SavedArea';
import { SettingsArea } from '../SettingsArea';

putDialogs(dialogs);

// What src/app/rest.ts loads, one file.

export const CONTENTS = {
  saved: SavedArea,
  settings: SettingsArea,
  account: AccountArea,
  help: PageArea,
  changelog: PageArea,
  privacy: PageArea,
  terms: PageArea,
};

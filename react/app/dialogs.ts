/** Puts in the page the dialogs that the modules of src/ draw in. The page's
 * HTML, made with none to write in, has no need of them. */
export const putDialogs = (html: string): void => {
  if (!import.meta.env.SSR) document.body.insertAdjacentHTML('beforeend', html);
};

// menu-one.js - only one section of the main menu is open at a time (used by start.js).
/** The entries of the main menu: taking one closes whatever is open. */
export const MENU_ENTRIES = '[data-go], [data-units], [data-editor], [data-options], [data-changes], [data-tut], [data-drop], [data-pt]';

/** close(): shuts every open section. Returns leave() (close and forget what is still loading) and
 *  take(loading, open): runs open(module, wanted) once `loading` is there, unless the player has taken another entry since. */
export function oneAtATime(close) {
  let turn = 0;
  return {
    leave() { turn++; close(); },
    take(loading, open) {
      const mine = turn, wanted = () => mine === turn;
      return loading.then((m) => (wanted() ? open(m, wanted) : undefined));
    },
  };
}

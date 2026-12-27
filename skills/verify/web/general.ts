// Rules any web app keeps, whatever its user does. Nothing in here knows the app: a file of its own
// rules re-exports these, per WEB.md. explore.mjs --self-test shows each one failing on broken.html.
import { always, eventually, next, now } from "@antithesishq/bombadil";
import { actions, extract, weighted } from "@antithesishq/bombadil/browser";
import { back, clicks, inputs, lastAction, scroll, waitOnce } from "@antithesishq/bombadil/browser/defaults/actions";
import { HOLDS, look } from "./look.mjs";
import { avoided, lingers, lingerWhile } from "./steer.ts";

export {
  noConsoleErrors,
  noUncaughtExceptions,
  noUnhandledPromiseRejections,
} from "@antithesishq/bombadil/browser/defaults/properties";

const ESCAPE = 27;
const page = extract(look);

export const neverStaysBlank = always(now(() => page.current.blank).implies(eventually(() => !page.current.blank).within(5, "seconds")));
export const loadingEnds = always(now(() => page.current.busy).implies(eventually(() => !page.current.busy).within(15, "seconds")));
export const alwaysAWayOn = always(now(() => page.current.controls === 0).implies(eventually(() => page.current.controls > 0).within(15, "seconds")));
export const noMissingOrFailedPage = always(() => HOLDS.noMissingOrFailedPage(page.current));
export const everyControlHasAName = always(() => HOLDS.everyControlHasAName(page.current));
export const idsAreUnique = always(() => HOLDS.idsAreUnique(page.current));
export const noRawValuesShown = always(() => HOLDS.noRawValuesShown(page.current));
export const noSidewaysScroll = always(() => HOLDS.noSidewaysScroll(page.current));
export const focusIsNeverHidden = always(() => HOLDS.focusIsNeverHidden(page.current));

const pressedEscape = () => {
  const action = lastAction.current;
  return typeof action === "object" && action !== null && "PressKey" in action && action.PressKey.code === ESCAPE;
};
// Closing may animate, so the popup gets a moment. One formula per number of popups open at once.
const escapeCloses = (open: number) =>
  now(() => page.current.popups === open).implies(
    next(now(pressedEscape).implies(eventually(() => page.current.popups < open).within(2, "seconds"))),
  );
export const escapeClosesAPopup = always(escapeCloses(1).and(escapeCloses(2)).and(escapeCloses(3)));

// The explorer acts many times a second, and leaving a page ends its wait: without lingering, a
// loader that never ends is always left behind before its time is up, and the rule holds. A rule of the
// app's own that gives something time asks for the same with `lingerWhile`.
lingerWhile(() => page.current.blank);
lingerWhile(() => page.current.busy);
lingerWhile(() => page.current.controls === 0);

// A popup that is closing still counts as open. Pressing what opens it at that moment would bring it
// back before it was ever seen closed, so after an Escape the explorer first watches it go.
const CLOSING_MS = 2_500; // Past the limit of the rule, so that a popup that stays is caught.
let closing: { open: number; since: number } | null = null;
lingerWhile(() => {
  const { popups } = page.current;
  if (pressedEscape() && popups > 0) closing ??= { open: popups, since: Date.now() };
  if (closing && (popups < closing.open || Date.now() - closing.since > CLOSING_MS)) closing = null;
  return closing !== null;
});

const wait = actions(() => ["Wait" as const]); // `waitOnce` never waits twice in a row.
const escape = actions(() => [{ PressKey: { code: ESCAPE } }]);

// Without actions of its own a spec gets the explorer's defaults, which on some apps are mostly
// reloads and waits. These act the way a person does: mostly pressing, sometimes typing.
const acts = weighted([
  [12, clicks.filter((action) => !avoided(action))],
  [4, inputs],
  [2, scroll],
  [2, escape],
  [1, back],
  [1, waitOnce],
]);

export const explore = weighted([
  [1, wait.when(lingers)],
  [1, acts.when(() => !lingers())],
]);

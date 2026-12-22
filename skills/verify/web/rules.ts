// What must always hold in this app. Each rule of its own names the document it comes from.
export * from "./general.ts";

// A rule of the app's own reads the page through `extract` and states what always holds:
//
//   import { always } from "@antithesishq/bombadil";
//   import { extract } from "@antithesishq/bombadil/browser";
//
//   // docs/basket.md: "The badge shows the number of lines in the basket."
//   const basket = extract(({ document }) => ({
//     badge: Number(document.querySelector("[data-testid=basket-count]")?.textContent ?? 0),
//     lines: document.querySelectorAll("[data-testid=basket-line]").length,
//     open: document.querySelector("[data-testid=basket]") !== null,
//   }));
//   export const badgeCountsLines = always(() => !basket.current.open || basket.current.badge === basket.current.lines);
//
// A general rule the app breaks today: export the others by name instead of `*`, and name here the
// rule left out and the issue that brings it back.

// Overrides the hardcoded menu prices in menu/, menu-left/, and menu-right/
// with live data synced from Square (see menu-prices.json, regenerated hourly
// by .github/workflows/sync-square-menu-prices.yml). Fails open throughout:
// if the fetch fails, or nothing matches for a given item, this leaves the
// hardcoded price already in the HTML untouched.
//
// Square's real catalog is more granular than this menu's display -- e.g.
// "Alani Energy" on the menu covers several separately-priced Square items
// (one per flavor), and "Sodas" covers a dozen single-can items. So
// data-square-item can hold several "|"-separated candidate Square item
// names; the first one found in menu-prices.json is used as representative
// for the group (safe in practice since the business keeps those variants at
// the same price -- see CLAUDE.md's "Square menu price sync" section for the
// full real-vs-displayed item mapping and why each group was chosen).
//
// A price-option span can carry its own data-square-item to point at a
// genuinely separate Square Item (e.g. Pizza: "Slice" and "Whole" are each
// their own Square Item, not variations of one "Pizza" item) -- that takes
// priority over the parent .menu-item's data-square-item + this option's
// data-square-variation.
(function () {
  "use strict";

  function formatPrice(amount) {
    return "$" + amount.toFixed(2);
  }

  // Finds the first candidate name (from a "|"-separated data-square-item
  // value) that exists in the price map.
  function resolveItem(prices, candidateNames) {
    var names = candidateNames.split("|");
    for (var i = 0; i < names.length; i++) {
      if (prices[names[i]]) return prices[names[i]];
    }
    return null;
  }

  // Picks the price to show when there's no on-page label to match a Square
  // variation name against: if every variation is priced the same, that's an
  // unambiguous answer; otherwise there's no safe way to guess which applies.
  function singlePrice(variations) {
    var values = Object.keys(variations).map(function (k) {
      return variations[k];
    });
    var allEqual = values.every(function (v) {
      return v === values[0];
    });
    return allEqual ? values[0] : null;
  }

  fetch("/menu-prices.json")
    .then(function (res) {
      if (!res.ok) throw new Error("menu-prices.json not reachable");
      return res.json();
    })
    .then(function (prices) {
      document.querySelectorAll(".menu-item[data-square-item]").forEach(function (li) {
        var variations = resolveItem(prices, li.getAttribute("data-square-item"));

        var options = li.querySelectorAll(".price-option");
        if (options.length > 0) {
          options.forEach(function (opt) {
            var ownItem = opt.getAttribute("data-square-item");
            var optVariations = ownItem ? resolveItem(prices, ownItem) : variations;
            if (!optVariations) return;

            var variationName = opt.getAttribute("data-square-variation");
            var price = variationName ? optVariations[variationName] : singlePrice(optVariations);
            if (price == null) return;
            var priceEl = opt.querySelector(".item-price");
            if (priceEl) priceEl.textContent = formatPrice(price);
          });
          return;
        }

        if (!variations) return;
        var price = singlePrice(variations);
        if (price == null) return;
        var priceEl = li.querySelector(".item-price");
        if (priceEl) priceEl.textContent = formatPrice(price);
      });
    })
    .catch(function () {
      // Square sync unreachable (offline TV, GitHub Pages hiccup, etc.) --
      // the hardcoded prices already in the HTML stand as-is.
    });
})();

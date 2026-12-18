#!/usr/bin/env node
// Pulls every ITEM from the Square Catalog (production) and writes
// menu-prices.json at the repo root: { "<Catalog Item name>": { "<Variation
// name>": <price in dollars>, ... }, ... }. Run by
// .github/workflows/sync-square-menu-prices.yml on a schedule; also runnable
// locally with SQUARE_PROD_ACCESS_TOKEN set for testing.
//
// Deliberately plain Node (native fetch, no npm install, no Square SDK) --
// this repo has no build step and no package.json, and this script doesn't
// need one either.

const token = process.env.SQUARE_PROD_ACCESS_TOKEN;
if (!token) {
  console.error("SQUARE_PROD_ACCESS_TOKEN is not set");
  process.exit(1);
}

async function fetchAllCatalogItems() {
  const items = [];
  let cursor;
  do {
    const url = new URL("https://connect.squareup.com/v2/catalog/list");
    url.searchParams.set("types", "ITEM");
    if (cursor) url.searchParams.set("cursor", cursor);

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Square catalog/list failed: ${res.status} ${body}`);
    }
    const data = await res.json();
    items.push(...(data.objects || []));
    cursor = data.cursor;
  } while (cursor);
  return items;
}

function dollars(price_money) {
  if (!price_money || price_money.amount == null) return null;
  return Number(price_money.amount) / 100;
}

function buildPriceMap(items) {
  // NOTE: the raw Square REST API returns snake_case fields (item_data,
  // item_variation_data, price_money) -- this is NOT the same shape the
  // Square Node SDK gives you (which camelCases everything for you). This
  // script calls the REST API directly with plain fetch, so it must use the
  // snake_case names. Confirmed against a real production catalog/list
  // response on 2026-12-01.
  const map = {};
  for (const obj of items) {
    const itemData = obj.item_data;
    if (!itemData || !itemData.name) continue;
    const variations = itemData.variations || [];
    const variationPrices = {};
    for (const v of variations) {
      const vData = v.item_variation_data;
      if (!vData) continue;
      const price = dollars(vData.price_money);
      if (price == null) continue; // variable-priced / no price set -- nothing to sync
      variationPrices[vData.name || "Regular"] = price;
    }
    if (Object.keys(variationPrices).length > 0) {
      map[itemData.name] = variationPrices;
    }
  }
  return map;
}

const items = await fetchAllCatalogItems();
const priceMap = buildPriceMap(items);

const fs = await import("node:fs/promises");
const path = await import("node:path");
const { fileURLToPath } = await import("node:url");
const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outPath = path.join(repoRoot, "menu-prices.json");

await fs.writeFile(outPath, JSON.stringify(priceMap, null, 2) + "\n");
console.log(`Wrote ${Object.keys(priceMap).length} items to ${outPath}`);

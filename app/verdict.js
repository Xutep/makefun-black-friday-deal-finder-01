// Price math and the "is it really a deal" signal for DealHound.
//
// A discount alone does not make a deal: a crossed-out price can be
// inflated, and a small cut on a new release can still be worth it when
// the product almost never goes on sale. So each deal carries an
// `evidence` flag (see deals.js) and the verdict combines it with the
// discount the two prices actually add up to.

export function discountOf(deal) {
  return (deal.usual - deal.sale) / deal.usual;
}

export function savingsOf(deal) {
  return deal.usual - deal.sale;
}

export function pctOf(deal) {
  return Math.round(discountOf(deal) * 100);
}

export function money(n) {
  return "$" + n.toFixed(2).replace(/\.00$/, "");
}

// The verdict: NEW LOW when a source calls it the lowest price tracked,
// BUNDLE VALUE when the saving comes from the bundle, otherwise graded
// by the discount the prices add up to.
export function verdictOf(deal) {
  const pct = pctOf(deal);
  if (deal.evidence === "lowest") {
    return { label: "NEW LOW", tone: "hot", blurb: "Lowest price tracked" };
  }
  if (deal.evidence === "bundle") {
    return { label: "BUNDLE VALUE", tone: "ok", blurb: "Saving from the bundle" };
  }
  if (pct >= 40) {
    return { label: "STRONG PRICE", tone: "good", blurb: pct + "% under list" };
  }
  if (pct >= 15) {
    return { label: "GOOD PRICE", tone: "ok", blurb: pct + "% under list" };
  }
  return { label: "MODEST", tone: "flat", blurb: pct + "% under list" };
}

// Whole-page stats, computed from the same numbers the cards show.
export function pageStats(deals) {
  const totalSavings = deals.reduce((sum, d) => sum + savingsOf(d), 0);
  const avgPct = Math.round(
    deals.reduce((sum, d) => sum + pctOf(d), 0) / Math.max(deals.length, 1),
  );
  const newLows = deals.filter((d) => verdictOf(d).label === "NEW LOW").length;
  return { count: deals.length, totalSavings, avgPct, newLows };
}

/**
 * Everything a screen can ask the server to do, by name, with the permission
 * it needs. One route (/api/admin/rpc) runs them, so an open tab keeps
 * working across a release, and a staff account later is one list of names.
 */

import type { Ctx } from "./context";
import { asObject, int, optInt, optText } from "./input";
import type { Permission } from "./permissions";
import { campaignList } from "./services/campaigns";
import { checkBooks } from "./services/check";
import { customerPage, payBackAdvance, receiveAccountPayment, saveCar, saveCustomer, saveMarketingAnswer, searchCustomers } from "./services/customers";
import { cancelJob, closeOldJob, finishJob, saveJob, setJobDay, undoFilm, useFilm } from "./services/jobs";
import { setLeadStatus, waitingList } from "./services/leads";
import { addExpense, cancelExpense, closeDay, moveCash } from "./services/money";
import { markPaymentChecked, setOrderStep } from "./services/orders";
import { listItems, saveBarcode, savePpfPrices, saveProduct, setPrice } from "./services/products";
import { takeBack } from "./services/returns";
import { closeQuote, getSale, listSales, makeSale, priceSale, saveQuote, setSaleLineCost } from "./services/sales";
import { saveSettings } from "./services/settings";
import { fillShortageNow } from "./services/shortages";
import { countItem, itemHistory, receiveDelivery, setCost, setLowLevel, writeOff } from "./services/stock";
import { paySupplier, saveSupplier, supplierNames } from "./services/suppliers";
import { activityLog } from "./services/today";
import { addClaim, cancelWarranty, closeClaim, createWarranty, searchWarranties } from "./services/warranties";

type Op<T> = { needs: Permission; run: (ctx: Ctx, input: unknown) => Promise<T> };
const op = <T>(needs: Permission, run: (ctx: Ctx, input: unknown) => Promise<T>): Op<T> => ({ needs, run });

export const OPS = {
  // selling
  "sell.items": op("sell", (ctx) => listItems(ctx)),
  "sell.price": op("sell", priceSale),
  "sell.save": op("sell", makeSale),
  "sell.list": op("sell", (ctx, i) => {
    const x = asObject(i);
    return listSales(ctx, { q: optText(x.q, 80) ?? "", day: optText(x.day, 10), before: optInt(x.before, "the page", 1) });
  }),
  "sell.get": op("sell", (ctx, i) => getSale(ctx, int(asObject(i).id, "the sale", 1))),
  "sale.lineCost": op("costs", setSaleLineCost),
  "quote.save": op("sell", saveQuote),
  "quote.close": op("sell", closeQuote),
  "return.save": op("returns", takeBack),
  // customers
  "customer.search": op("customers", (ctx, i) => {
    const x = asObject(i);
    return searchCustomers(ctx, optText(x.q, 80) ?? "", x.filter === "owes" || x.filter === "wholesale" ? x.filter : "all", optInt(x.limit, "the limit", 1, 100) ?? 50);
  }),
  "customer.get": op("customers", (ctx, i) => customerPage(ctx, int(asObject(i).id, "the customer", 1))),
  "customer.save": op("customers", saveCustomer),
  "customer.car": op("customers", saveCar),
  "customer.marketing": op("customers", saveMarketingAnswer),
  "customer.pay": op("sell", receiveAccountPayment),
  "customer.payback": op("returns", payBackAdvance),
  // stock and products
  "stock.count": op("stock.change", countItem),
  "stock.receive": op("stock.change", receiveDelivery),
  "stock.writeoff": op("stock.change", writeOff),
  "stock.cost": op("costs", setCost),
  "stock.low": op("stock.change", setLowLevel),
  "stock.history": op("stock.view", (ctx, i) => {
    const x = asObject(i);
    return itemHistory(ctx, int(x.variantId, "the item", 1), optInt(x.before, "the page", 1));
  }),
  "stock.fill": op("stock.change", fillShortageNow),
  "product.save": op("products", saveProduct),
  "product.price": op("products", setPrice),
  "product.barcode": op("stock.change", saveBarcode),
  "ppf.prices": op("products", savePpfPrices),
  // orders
  "order.step": op("orders", setOrderStep),
  "order.checked": op("money", markPaymentChecked),
  "lead.status": op("orders", setLeadStatus),
  "lead.waiting": op("orders", (ctx, i) => waitingList(ctx, optInt(asObject(i).variantId, "the item", 1))),
  "job.save": op("orders", saveJob),
  "job.day": op("orders", setJobDay),
  "job.film": op("stock.change", useFilm),
  "job.filmback": op("stock.change", undoFilm),
  "job.finish": op("sell", finishJob),
  "job.cancel": op("orders", cancelJob),
  "job.before": op("money", closeOldJob),
  // money
  "supplier.names": op("stock.change", (ctx) => supplierNames(ctx)),
  "supplier.save": op("money", saveSupplier),
  "supplier.pay": op("money", paySupplier),
  "expense.save": op("money", addExpense),
  "expense.cancel": op("money", cancelExpense),
  "cash.close": op("money", closeDay),
  "cash.move": op("money", moveCash),
  // warranties and campaigns
  "warranty.search": op("warranties", (ctx, i) => searchWarranties(ctx, optText(asObject(i).q, 80) ?? "")),
  "warranty.save": op("warranties", createWarranty),
  "warranty.cancel": op("warranties", cancelWarranty),
  "claim.save": op("warranties", addClaim),
  "claim.close": op("warranties", closeClaim),
  "campaign.list": op("campaigns", campaignList),
  // settings
  "settings.save": op("settings", saveSettings),
  "settings.check": op("settings", (ctx) => checkBooks(ctx)),
  "settings.activity": op("settings", (ctx, i) => activityLog(ctx, optInt(asObject(i).before, "the page", 1))),
} as const;

export type OpName = keyof typeof OPS;
export type OpResult<K extends OpName> = Awaited<ReturnType<(typeof OPS)[K]["run"]>>;

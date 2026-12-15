"use client";

import { useEffect, useRef, useState } from "react";
import { AppIcon } from "../_components/icons";
import PackageTable from "../_components/PackageTable";
import {
  ITEMS,
  ITEM_UNITS,
  createRationDesk,
  type Item,
  type RationDesk,
} from "@/lib/ration-desk";

// Share one saved desk with the families page so families, stock and slips stay together.
const STORAGE_KEY = "ration-desk-01-families";

const zeroStock = (): Record<Item, number> => {
  const stock = {} as Record<Item, number>;
  for (const item of ITEMS) stock[item] = 0;
  return stock;
};

function readSaved(): unknown {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

export default function StockPage() {
  const deskRef = useRef<RationDesk | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [stock, setStock] = useState<Record<Item, number>>(zeroStock);
  const [lowItems, setLowItems] = useState<Item[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");

  // Load the saved desk in the browser only, then write back after each successful addition.
  useEffect(() => {
    const desk = createRationDesk(readSaved());
    deskRef.current = desk;
    setStock(desk.getStock());
    setLowItems(desk.getLowStockItems());
  }, []);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const desk = deskRef.current;
    if (!desk) return;

    const form = new FormData(event.currentTarget);
    const item = String(form.get("item") ?? "");
    const quantity = Number(form.get("quantity"));

    const result = desk.addStock(item, quantity);
    if (!result.ok) {
      // R12, R15: show every error on its own line, write nothing, and keep the table unchanged.
      setErrors(result.error.split("\n"));
      setNotice("");
      return;
    }

    // R12, R15: save only after a successful addition.
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(desk.getData()));
    setStock(desk.getStock());
    setLowItems(desk.getLowStockItems());
    setErrors([]);
    const addedItem = item as Item;
    setNotice(`Added ${quantity} ${ITEM_UNITS[addedItem]} of ${addedItem}.`);
    formRef.current?.reset();
  }

  return (
    <main className="page-content">
      <header className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">Inventory</p>
          <h1 className="page-title">Stock</h1>
          <p className="page-subtitle">
            Add incoming ration supplies and watch the five desk items that need
            replenishment.
          </p>
        </div>
        <div className="page-actions">
          <span className={lowItems.length > 0 ? "badge badge-warning" : "badge badge-success"}>
            <AppIcon name={lowItems.length > 0 ? "alert" : "check"} size={14} />
            {lowItems.length > 0
              ? `${lowItems.length} low-stock ${lowItems.length === 1 ? "item" : "items"}`
              : "Stock levels healthy"}
          </span>
        </div>
      </header>

      <div className="content-grid content-grid--form">
        <section className="card">
          <header className="card-header">
            <div>
              <h2 className="card-title">Add stock</h2>
              <p className="card-subtitle">
                Record a new delivery of ration items at the desk.
              </p>
            </div>
            <span className="card-icon">
              <AppIcon name="plus" size={20} />
            </span>
          </header>

          <form ref={formRef} className="form-grid" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="item">Item</label>
              <select id="item" name="item" required defaultValue="">
                <option value="" disabled>
                  Choose an item
                </option>
                {ITEMS.map((item) => (
                  <option key={item} value={item}>
                    {item} ({ITEM_UNITS[item]})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="quantity">Quantity</label>
              <input
                id="quantity"
                name="quantity"
                type="number"
                required
                min={1}
                step={1}
                defaultValue={1}
              />
              <p className="field-hint">Whole number above 0.</p>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                <AppIcon name="plus" size={17} />
                Add stock
              </button>
            </div>
          </form>

          {errors.length > 0 ? (
            <div role="alert" className="alert alert-error" style={{ marginTop: 18 }}>
              <span className="alert-icon">
                <AppIcon name="alert" size={18} />
              </span>
              <div className="alert-body">
                <p className="alert-title">Could not add stock</p>
                {errors.map((error) => (
                  <p key={error}>{error}</p>
                ))}
              </div>
            </div>
          ) : null}

          {notice ? (
            <div role="status" className="alert alert-success" style={{ marginTop: 18 }}>
              <span className="alert-icon">
                <AppIcon name="check" size={18} />
              </span>
              <div className="alert-body">
                <p>{notice}</p>
              </div>
            </div>
          ) : null}
        </section>

        <aside className="card">
          <header className="card-header">
            <div>
              <h2 className="card-title">Low-stock warning</h2>
              <p className="card-subtitle">
                Items at 10 or less need attention.
              </p>
            </div>
            <span className="card-icon">
              <AppIcon name="alert" size={20} />
            </span>
          </header>

          {lowItems.length === 0 ? (
            <div className="alert alert-success">
              <span className="alert-icon">
                <AppIcon name="check" size={18} />
              </span>
              <div className="alert-body">
                <p className="alert-title">No items are running low</p>
                <p>All five ration items are above the warning level.</p>
              </div>
            </div>
          ) : (
            <div role="alert" className="alert alert-warning">
              <span className="alert-icon">
                <AppIcon name="alert" size={18} />
              </span>
              <div className="alert-body">
                <p className="alert-title">
                  The following items are running low (10 or less):
                </p>
                <ul>
                  {lowItems.map((item) => (
                    <li key={item}>
                      <strong>{item}</strong>: {stock[item]} {ITEM_UNITS[item]} left
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </aside>
      </div>

      <section className="card">
        <header className="card-header">
          <div>
            <h2 className="card-title">Current stock</h2>
            <p className="card-subtitle">
              Live quantities available for the next ration handout.
            </p>
          </div>
          <span className="badge badge-neutral">{ITEMS.length} items</span>
        </header>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col" className="is-right">
                  Stock
                </th>
                <th scope="col">Unit</th>
                <th scope="col">Warning</th>
              </tr>
            </thead>
            <tbody>
              {ITEMS.map((item) => (
                <tr key={item}>
                  <td className="cell-strong" style={{ textTransform: "capitalize" }}>
                    {item}
                  </td>
                  <td className="is-right cell-strong">{stock[item]}</td>
                  <td>{ITEM_UNITS[item]}</td>
                  <td>
                    {lowItems.includes(item) ? (
                      <span className="badge badge-warning">
                        <AppIcon name="alert" size={13} />
                        Low stock
                      </span>
                    ) : (
                      <span className="badge badge-success">
                        <AppIcon name="check" size={13} />
                        Available
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <header className="card-header">
          <div>
            <h2 className="card-title">Ration packages</h2>
            <p className="card-subtitle">
              Standard quantities handed out for each family size.
            </p>
          </div>
          <span className="badge badge-info">R13</span>
        </header>
        <PackageTable />
      </section>
    </main>
  );
}

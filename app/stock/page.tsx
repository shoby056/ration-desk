"use client";

import { useEffect, useRef, useState } from "react";
import {
  ITEMS,
  ITEM_UNITS,
  PACKAGES,
  createRationDesk,
  type Item,
  type RationDesk,
} from "@/lib/ration-desk";

// Share one saved desk with the families page so families, stock and slips stay together.
const STORAGE_KEY = "ration-desk-01-families";

const PACKAGE_ROWS = [
  { pkg: PACKAGES.small, familySize: "1 to 4 members" },
  { pkg: PACKAGES.large, familySize: "5 or more members" },
];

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
    <main>
      <h1>Stock</h1>

      <form ref={formRef} onSubmit={handleSubmit}>
        <p>
          <label htmlFor="item">Item</label>
          <br />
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
        </p>

        <p>
          <label htmlFor="quantity">Quantity</label>
          <br />
          <input
            id="quantity"
            name="quantity"
            type="number"
            required
            min={1}
            step={1}
            defaultValue={1}
          />
        </p>

        <button type="submit">Add stock</button>
      </form>

      {errors.length > 0 ? (
        <div role="alert">
          {errors.map((error) => (
            <p key={error}>{error}</p>
          ))}
        </div>
      ) : null}

      {notice ? <p role="status">{notice}</p> : null}

      <h2>Low-stock warning</h2>
      {lowItems.length === 0 ? (
        <p>No items are running low.</p>
      ) : (
        <div role="alert">
          <p>The following items are running low (10 or less):</p>
          <ul>
            {lowItems.map((item) => (
              <li key={item}>
                {item}: {stock[item]} {ITEM_UNITS[item]} left
              </li>
            ))}
          </ul>
        </div>
      )}

      <h2>Current stock</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col">Stock</th>
            <th scope="col">Unit</th>
            <th scope="col">Warning</th>
          </tr>
        </thead>
        <tbody>
          {ITEMS.map((item) => (
            <tr key={item}>
              <td>{item}</td>
              <td>{stock[item]}</td>
              <td>{ITEM_UNITS[item]}</td>
              <td>{lowItems.includes(item) ? "Low stock" : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Ration packages</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Package</th>
            <th scope="col">Family size</th>
            {ITEMS.map((item) => (
              <th scope="col" key={item}>
                {item} ({ITEM_UNITS[item]})
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PACKAGE_ROWS.map(({ pkg, familySize }) => (
            <tr key={pkg.name}>
              <td>{pkg.name}</td>
              <td>{familySize}</td>
              {ITEMS.map((item) => (
                <td key={item}>{pkg.items[item]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}

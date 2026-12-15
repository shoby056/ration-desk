"use client";

import { useEffect, useRef, useState } from "react";
import {
  ITEMS,
  ITEM_UNITS,
  createRationDesk,
  getPackage,
  maskCnic,
  type Item,
  type PackageName,
  type RationDesk,
} from "@/lib/ration-desk";

// Share one saved desk with the families and stock pages.
const STORAGE_KEY = "ration-desk-01-families";

type Slip = {
  slip: string;
  name: string;
  maskedCnic: string;
  area: string;
  date: string;
  volunteerName: string;
  packageName: PackageName;
  items: Record<Item, number>;
};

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

/** Today's local date in YYYY-MM-DD form for the prefilled date field. */
function todayDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function DistributionPage() {
  const deskRef = useRef<RationDesk | null>(null);
  const [date, setDate] = useState("");
  const [stock, setStock] = useState<Record<Item, number>>(zeroStock);
  const [lowItems, setLowItems] = useState<Item[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [slip, setSlip] = useState<Slip | null>(null);

  // Load the saved desk in the browser only, then write back after each successful handout.
  useEffect(() => {
    const desk = createRationDesk(readSaved());
    deskRef.current = desk;
    setStock(desk.getStock());
    setLowItems(desk.getLowStockItems());
    setDate(todayDate());
  }, []);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const desk = deskRef.current;
    if (!desk) return;

    const form = new FormData(event.currentTarget);
    const cnic = String(form.get("cnic") ?? "");
    const enteredDate = String(form.get("date") ?? "");
    const volunteerName = String(form.get("volunteerName") ?? "");

    // V2–V4: distribute trims and validates the volunteer name before saving.
    const result = desk.distribute(cnic, enteredDate, volunteerName);
    if (!result.ok) {
      // Q6 (confirmed), R19, R20, S5: show all applicable refusal messages, no slip, save nothing.
      setErrors(result.error.split("\n"));
      setSlip(null);
      return;
    }

    // R9, S4: use the family's masked CNIC on the slip, never the full value.
    const family = desk.getFamily(cnic);
    if (!family) return;
    const rationPackage = getPackage(family.members);

    // R20, R21, S6: save only after a successful handout and refresh stock and warnings.
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(desk.getData()));
    setStock(desk.getStock());
    setLowItems(desk.getLowStockItems());
    setErrors([]);
    setSlip({
      slip: result.slip,
      name: family.name,
      maskedCnic: maskCnic(family.cnic),
      area: family.area,
      date: enteredDate,
      volunteerName: result.volunteerName,
      packageName: rationPackage.name,
      items: { ...result.package },
    });
  }

  return (
    <main>
      <h1>Distribution day</h1>

      <form onSubmit={handleSubmit}>
        <p>
          <label htmlFor="cnic">CNIC</label>
          <br />
          <input
            id="cnic"
            name="cnic"
            type="text"
            required
            placeholder="42101-1234567-1"
            autoComplete="off"
          />
        </p>

        <p>
          <label htmlFor="date">Distribution date</label>
          <br />
          <input
            id="date"
            name="date"
            type="date"
            required
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </p>

        <p>
          <label htmlFor="volunteerName">Volunteer name</label>
          <br />
          <input
            id="volunteerName"
            name="volunteerName"
            type="text"
            autoComplete="off"
          />
        </p>

        <button type="submit">Give Ration</button>
      </form>

      {errors.length > 0 ? (
        <div role="alert">
          {errors.map((error) => (
            <p key={error}>{error}</p>
          ))}
        </div>
      ) : null}

      {slip ? (
        <section aria-label="Distribution slip">
          <h2>Distribution slip</h2>
          <dl>
            <dt>Slip number</dt>
            <dd>{slip.slip}</dd>
            <dt>Family name</dt>
            <dd>{slip.name}</dd>
            <dt>CNIC</dt>
            <dd>{slip.maskedCnic}</dd>
            <dt>Area</dt>
            <dd>{slip.area}</dd>
            <dt>Date</dt>
            <dd>{slip.date}</dd>
            <dt>Volunteer name</dt>
            <dd>{slip.volunteerName}</dd>
            <dt>Package</dt>
            <dd>{slip.packageName}</dd>
          </dl>
          <table>
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">Quantity</th>
                <th scope="col">Unit</th>
              </tr>
            </thead>
            <tbody>
              {ITEMS.map((item) => (
                <tr key={item}>
                  <td>{item}</td>
                  <td>{slip.items[item]}</td>
                  <td>{ITEM_UNITS[item]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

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
    </main>
  );
}

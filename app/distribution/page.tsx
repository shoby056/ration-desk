"use client";

import { useEffect, useRef, useState } from "react";
import { AppIcon } from "../_components/icons";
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
    <main className="page-content">
      <header className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">Ration handout</p>
          <h1 className="page-title">Distribution day</h1>
          <p className="page-subtitle">
            Verify the family, record the volunteer name, and give the monthly
            ration package with a clear slip.
          </p>
        </div>
        <div className="page-actions">
          <span className="badge badge-info">
            <AppIcon name="distribution" size={14} />
            One handout per family each month
          </span>
        </div>
      </header>

      <div className="content-grid content-grid--form">
        <section className="card">
          <header className="card-header">
            <div>
              <h2 className="card-title">Give ration</h2>
              <p className="card-subtitle">
                Enter the family CNIC, distribution date and volunteer name.
              </p>
            </div>
            <span className="card-icon">
              <AppIcon name="distribution" size={20} />
            </span>
          </header>

          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="field field--full">
              <label htmlFor="cnic">CNIC</label>
              <input
                id="cnic"
                name="cnic"
                type="text"
                required
                placeholder="42101-1234567-1"
                autoComplete="off"
              />
              <p className="field-hint">Format: 5 digits - 7 digits - 1 digit.</p>
            </div>

            <div className="field">
              <label htmlFor="date">Distribution date</label>
              <input
                id="date"
                name="date"
                type="date"
                required
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="volunteerName">Volunteer name</label>
              <input
                id="volunteerName"
                name="volunteerName"
                type="text"
                autoComplete="off"
                placeholder="e.g. Fatima Khan"
              />
              <p className="field-hint">Required to record who gave the ration.</p>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                <AppIcon name="check" size={17} />
                Give Ration
              </button>
            </div>
          </form>

          {errors.length > 0 ? (
            <div role="alert" className="alert alert-error" style={{ marginTop: 18 }}>
              <span className="alert-icon">
                <AppIcon name="alert" size={18} />
              </span>
              <div className="alert-body">
                <p className="alert-title">Ration could not be given</p>
                {errors.map((error) => (
                  <p key={error}>{error}</p>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <aside className="card">
          <header className="card-header">
            <div>
              <h2 className="card-title">Low-stock warning</h2>
              <p className="card-subtitle">Check available items before handing out.</p>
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

      {slip ? (
        <section
          aria-label="Distribution slip"
          className="card slip-card u-mt-20"
        >
          <div className="slip-header">
            <div>
              <p className="eyebrow">Handout record</p>
              <h2 className="card-title">Distribution slip</h2>
              <p className="card-subtitle">
                Ration was given successfully and stock has been updated.
              </p>
            </div>
            <span className="slip-number">
              <AppIcon name="check" size={15} />
              Slip #{slip.slip}
            </span>
          </div>

          <dl className="detail-grid">
            <div className="detail-item">
              <dt>Slip number</dt>
              <dd>{slip.slip}</dd>
            </div>
            <div className="detail-item">
              <dt>Family name</dt>
              <dd>{slip.name}</dd>
            </div>
            <div className="detail-item">
              <dt>CNIC</dt>
              <dd className="cell-mono">{slip.maskedCnic}</dd>
            </div>
            <div className="detail-item">
              <dt>Area</dt>
              <dd>{slip.area}</dd>
            </div>
            <div className="detail-item">
              <dt>Date</dt>
              <dd>{slip.date}</dd>
            </div>
            <div className="detail-item">
              <dt>Volunteer name</dt>
              <dd>{slip.volunteerName}</dd>
            </div>
            <div className="detail-item">
              <dt>Package</dt>
              <dd>
                <span className="badge badge-info">{slip.packageName}</span>
              </dd>
            </div>
          </dl>

          <div className="table-wrap">
            <table className="table-compact">
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col" className="is-right">
                    Quantity
                  </th>
                  <th scope="col">Unit</th>
                </tr>
              </thead>
              <tbody>
                {ITEMS.map((item) => (
                  <tr key={item}>
                    <td className="cell-strong" style={{ textTransform: "capitalize" }}>
                      {item}
                    </td>
                    <td className="is-right cell-strong">{slip.items[item]}</td>
                    <td>{ITEM_UNITS[item]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <section className="card u-mt-20">
        <header className="card-header">
          <div>
            <h2 className="card-title">Current stock</h2>
            <p className="card-subtitle">
              Stock quantities after the latest successful handout.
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
    </main>
  );
}

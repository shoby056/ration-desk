"use client";

import { useEffect, useRef, useState } from "react";
import { AppIcon } from "../_components/icons";
import {
  AREAS,
  createRationDesk,
  maskCnic,
  type Family,
  type FamilyInput,
  type RationDesk,
  type Status,
} from "@/lib/ration-desk";

const STORAGE_KEY = "ration-desk-01-families";

/** R8 statuses in plain words for the screen. */
const STATUS_TEXT: Record<Status, string> = {
  eligible: "eligible",
  review: "needs review",
  not_eligible: "not eligible",
};

const STATUS_BADGE: Record<Status, string> = {
  eligible: "badge badge-success",
  review: "badge badge-warning",
  not_eligible: "badge badge-danger",
};

type SavedData = { families?: Family[] };

function readSaved(): unknown {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

function savedFamilies(desk: RationDesk): Family[] {
  const data = desk.getData() as SavedData | undefined;
  return Array.isArray(data?.families) ? data.families : [];
}

export default function FamiliesPage() {
  const deskRef = useRef<RationDesk | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [families, setFamilies] = useState<Family[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");

  // Load the saved desk in the browser only, then write back after each save.
  useEffect(() => {
    const desk = createRationDesk(readSaved());
    deskRef.current = desk;
    setFamilies(savedFamilies(desk));
  }, []);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const desk = deskRef.current;
    if (!desk) return;

    const form = new FormData(event.currentTarget);
    const input: FamilyInput = {
      name: String(form.get("name") ?? ""),
      cnic: String(form.get("cnic") ?? ""),
      phone: String(form.get("phone") ?? ""),
      area: String(form.get("area") ?? ""),
      members: Number(form.get("members")),
      income: Number(form.get("income")),
    };

    const result = desk.registerFamily(input);
    if (!result.ok) {
      // R10: every error on its own line, and nothing is saved.
      setErrors(result.error.split("\n"));
      setNotice("");
      return;
    }

    // R10: save only after a successful registration.
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(desk.getData()));
    setFamilies(savedFamilies(desk));
    setErrors([]);
    setNotice(`Saved. Status: ${STATUS_TEXT[result.status]}.`);
    formRef.current?.reset();
  }

  return (
    <main className="page-content">
      <header className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">Family registry</p>
          <h1 className="page-title">Register a family</h1>
          <p className="page-subtitle">
            Add a household to the desk register. Eligibility is calculated from
            monthly income per family member.
          </p>
        </div>
        <div className="page-actions">
          <span className="badge badge-info">
            <AppIcon name="families" size={14} />
            {families.length} registered
          </span>
        </div>
      </header>

      <div className="content-grid content-grid--form">
        <section className="card">
          <header className="card-header">
            <div>
              <h2 className="card-title">Family details</h2>
              <p className="card-subtitle">
                All fields are required to register a household.
              </p>
            </div>
            <span className="card-icon">
              <AppIcon name="families" size={20} />
            </span>
          </header>

          <form ref={formRef} className="form-grid" onSubmit={handleSubmit}>
            <div className="field field--full">
              <label htmlFor="name">Head of family name</label>
              <input
                id="name"
                name="name"
                type="text"
                required
                autoComplete="off"
                placeholder="e.g. Ayesha Bibi"
              />
            </div>

            <div className="field">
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
              <label htmlFor="phone">Phone</label>
              <input
                id="phone"
                name="phone"
                type="text"
                required
                placeholder="03001234567"
                autoComplete="off"
              />
              <p className="field-hint">11 digits, starting with 03.</p>
            </div>

            <div className="field">
              <label htmlFor="area">Area</label>
              <select id="area" name="area" required defaultValue="">
                <option value="" disabled>
                  Choose an area
                </option>
                {AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="members">Family members</label>
              <input
                id="members"
                name="members"
                type="number"
                required
                min={1}
                max={20}
                step={1}
                defaultValue={1}
              />
              <p className="field-hint">Whole number from 1 to 20.</p>
            </div>

            <div className="field">
              <label htmlFor="income">Monthly income (Rs)</label>
              <input
                id="income"
                name="income"
                type="number"
                required
                min={0}
                step={1}
                defaultValue={0}
              />
              <p className="field-hint">Total household income in whole rupees.</p>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                <AppIcon name="plus" size={17} />
                Register family
              </button>
            </div>
          </form>

          {errors.length > 0 ? (
            <div role="alert" className="alert alert-error" style={{ marginTop: 18 }}>
              <span className="alert-icon">
                <AppIcon name="alert" size={18} />
              </span>
              <div className="alert-body">
                <p className="alert-title">Could not register family</p>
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
              <h2 className="card-title">Registration guide</h2>
              <p className="card-subtitle">How the desk checks each family.</p>
            </div>
            <span className="card-icon">
              <AppIcon name="info" size={20} />
            </span>
          </header>

          <div className="info-panel">
            <h3 className="info-panel-title">
              <AppIcon name="check" size={16} />
              Eligibility by income
            </h3>
            <ul className="info-list">
              <li>
                <span className="badge badge-success">Eligible</span>
                Up to Rs 8,000 per person
              </li>
              <li>
                <span className="badge badge-warning">Review</span>
                Above Rs 8,000 up to Rs 12,000
              </li>
              <li>
                <span className="badge badge-danger">Not eligible</span>
                Above Rs 12,000 per person
              </li>
            </ul>
          </div>

          <div className="info-panel">
            <h3 className="info-panel-title">
              <AppIcon name="info" size={16} />
              CNIC privacy
            </h3>
            <p className="info-panel-text">
              Full CNICs are never shown on screen. The register displays a masked
              CNIC such as 42101-*******-1.
            </p>
          </div>
        </aside>
      </div>

      <section className="card">
        <header className="card-header">
          <div>
            <h2 className="card-title">Saved families</h2>
            <p className="card-subtitle">
              Households registered at this welfare desk.
            </p>
          </div>
          <span className="badge badge-neutral">{families.length} total</span>
        </header>

        {families.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">
              <AppIcon name="families" size={22} />
            </span>
            <p className="empty-title">No families registered yet</p>
            <p className="empty-text">
              Use the registration form above to add the first family to the desk.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">CNIC</th>
                  <th scope="col">Area</th>
                  <th scope="col" className="is-right">
                    Members
                  </th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {families.map((family) => (
                  <tr key={family.cnic}>
                    <td className="cell-strong">{family.name}</td>
                    {/* R9: never show the full CNIC, only the masked form. */}
                    <td className="cell-mono">{maskCnic(family.cnic)}</td>
                    <td>{family.area}</td>
                    <td className="is-right">{family.members}</td>
                    <td>
                      <span className={STATUS_BADGE[family.status]}>
                        {STATUS_TEXT[family.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

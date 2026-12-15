"use client";

import { useEffect, useRef, useState } from "react";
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
    <main>
      <h1>Register a family</h1>

      <form ref={formRef} onSubmit={handleSubmit}>
        <p>
          <label htmlFor="name">Head of family name</label>
          <br />
          <input id="name" name="name" type="text" required autoComplete="off" />
        </p>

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
          <label htmlFor="phone">Phone</label>
          <br />
          <input
            id="phone"
            name="phone"
            type="text"
            required
            placeholder="03001234567"
            autoComplete="off"
          />
        </p>

        <p>
          <label htmlFor="area">Area</label>
          <br />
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
        </p>

        <p>
          <label htmlFor="members">Family members</label>
          <br />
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
        </p>

        <p>
          <label htmlFor="income">Monthly income (Rs)</label>
          <br />
          <input
            id="income"
            name="income"
            type="number"
            required
            min={0}
            step={1}
            defaultValue={0}
          />
        </p>

        <button type="submit">Register family</button>
      </form>

      {errors.length > 0 ? (
        <div role="alert">
          {errors.map((error) => (
            <p key={error}>{error}</p>
          ))}
        </div>
      ) : null}

      {notice ? <p role="status">{notice}</p> : null}

      <h2>Saved families</h2>
      {families.length === 0 ? (
        <p>No families registered yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">CNIC</th>
              <th scope="col">Area</th>
              <th scope="col">Members</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {families.map((family) => (
              <tr key={family.cnic}>
                <td>{family.name}</td>
                {/* R9: never show the full CNIC, only the masked form. */}
                <td>{maskCnic(family.cnic)}</td>
                <td>{family.area}</td>
                <td>{family.members}</td>
                <td>{STATUS_TEXT[family.status]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}

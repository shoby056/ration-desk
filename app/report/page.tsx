"use client";

import { useEffect, useRef, useState } from "react";
import {
  AREAS,
  ITEMS,
  ITEM_UNITS,
  createRationDesk,
  isValidReportMonth,
  makeMonthlyReportCsv,
  maskCnic,
  type MonthlyReport,
  type RationDesk,
} from "@/lib/ration-desk";

// Share one saved desk with the families, stock and distribution pages.
const STORAGE_KEY = "ration-desk-01-families";
const MONTH_ERROR = "Choose a month to see the monthly report.";

function readSaved(): unknown {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

/** The current local month in YYYY-MM form for the default month picker value. */
function currentMonth(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export default function ReportPage() {
  const deskRef = useRef<RationDesk | null>(null);
  const [month, setMonth] = useState("");
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [monthError, setMonthError] = useState("");

  // Load the saved desk in the browser only. The report is read-only.
  useEffect(() => {
    const desk = createRationDesk(readSaved());
    deskRef.current = desk;
    const initialMonth = currentMonth();
    setMonth(initialMonth);
    setReport(desk.getMonthlyReport(initialMonth));
  }, []);

  function handleMonthChange(event: React.ChangeEvent<HTMLInputElement>) {
    const nextMonth = event.target.value;
    setMonth(nextMonth);
    const desk = deskRef.current;
    if (!desk || !isValidReportMonth(nextMonth)) {
      setReport(null);
      setMonthError(MONTH_ERROR);
      return;
    }
    setReport(desk.getMonthlyReport(nextMonth));
    setMonthError("");
  }

  function handleDownload() {
    const desk = deskRef.current;
    if (!desk || !report || !isValidReportMonth(month)) return;

    const csv = makeMonthlyReportCsv(month, report, (cnic) =>
      desk.getFamily(cnic),
    );
    const blob = new Blob([csv.content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = csv.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  // R9, R25-g: only names and masked CNICs are prepared for the screen.
  const notServedRows = report
    ? report.notServed.map((cnic, index) => {
        const family = deskRef.current?.getFamily(cnic);
        const maskedCnic = maskCnic(cnic);
        return {
          key: `${maskedCnic}-${index}`,
          name: family?.name ?? "",
          maskedCnic,
        };
      })
    : [];

  const showReport = report !== null && monthError === "";

  return (
    <main>
      <h1>Monthly report</h1>

      <p>
        <label htmlFor="month">Report month</label>
        <br />
        <input
          id="month"
          name="month"
          type="month"
          required
          value={month}
          onChange={handleMonthChange}
        />
      </p>

      {monthError ? (
        <div role="alert">
          <p>{monthError}</p>
        </div>
      ) : null}

      {!report && !monthError ? <p>Loading report...</p> : null}

      {showReport && report ? (
        <>
          <h2>Total families served</h2>
          <p>{report.familiesServed}</p>

          <h2>Families served by area</h2>
          <table>
            <thead>
              <tr>
                <th scope="col">Area</th>
                <th scope="col">Families served</th>
              </tr>
            </thead>
            <tbody>
              {AREAS.map((area) => (
                <tr key={area}>
                  <td>{area}</td>
                  <td>{report.byArea[area]}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2>Stock used</h2>
          <table>
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">Quantity used</th>
                <th scope="col">Unit</th>
              </tr>
            </thead>
            <tbody>
              {ITEMS.map((item) => (
                <tr key={item}>
                  <td>{item}</td>
                  <td>{report.stockUsed[item]}</td>
                  <td>{ITEM_UNITS[item]}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2>Eligible families not served</h2>
          {notServedRows.length === 0 ? (
            <p>No eligible families are waiting for ration.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th scope="col">Family name</th>
                  <th scope="col">CNIC</th>
                </tr>
              </thead>
              <tbody>
                {notServedRows.map((row) => (
                  <tr key={row.key}>
                    <td>{row.name}</td>
                    <td>{row.maskedCnic}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <p>
            <button type="button" onClick={handleDownload}>
              Download CSV
            </button>
          </p>
        </>
      ) : null}
    </main>
  );
}

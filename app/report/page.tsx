"use client";

import { useEffect, useRef, useState } from "react";
import { AppIcon } from "../_components/icons";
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
    <main className="page-content">
      <header className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">Reporting</p>
          <h1 className="page-title">Monthly report</h1>
          <p className="page-subtitle">
            See how many families received ration, where they live, how much stock
            was used and who is still waiting.
          </p>
        </div>
        <div className="page-actions">
          <span className="badge badge-info">
            <AppIcon name="report" size={14} />
            Read-only overview
          </span>
        </div>
      </header>

      <section className="card filter-card">
        <div className="field filter-field">
          <label htmlFor="month">Report month</label>
          <input
            id="month"
            name="month"
            type="month"
            required
            value={month}
            onChange={handleMonthChange}
          />
        </div>
        <div className="filter-actions">
          {showReport ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleDownload}
            >
              <AppIcon name="download" size={17} />
              Download CSV
            </button>
          ) : null}
        </div>
      </section>

      {monthError ? (
        <div role="alert" className="alert alert-error">
          <span className="alert-icon">
            <AppIcon name="alert" size={18} />
          </span>
          <div className="alert-body">
            <p>{monthError}</p>
          </div>
        </div>
      ) : null}

      {!report && !monthError ? (
        <div className="loading-state" role="status">
          <span className="loading-spinner" aria-hidden="true" />
          Loading report...
        </div>
      ) : null}

      {showReport && report ? (
        <div className="section-stack">
          <section className="report-total-card">
            <div>
              <p className="report-total-label">Total families served</p>
              <p className="report-total-value">{report.familiesServed}</p>
              <p className="card-subtitle">
                Successful ration handouts recorded in {month}.
              </p>
            </div>
            <span className="report-total-icon">
              <AppIcon name="families" size={25} />
            </span>
          </section>

          <div className="content-grid--even">
            <section className="card">
              <header className="card-header">
                <div>
                  <h2 className="card-title">Families served by area</h2>
                  <p className="card-subtitle">
                    Every service area, including zero counts.
                  </p>
                </div>
                <span className="card-icon">
                  <AppIcon name="families" size={20} />
                </span>
              </header>
              <div className="table-wrap">
                <table className="table-compact">
                  <thead>
                    <tr>
                      <th scope="col">Area</th>
                      <th scope="col" className="is-right">
                        Families served
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {AREAS.map((area) => (
                      <tr key={area}>
                        <td className="cell-strong">{area}</td>
                        <td className="is-right cell-strong">
                          {report.byArea[area]}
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
                  <h2 className="card-title">Stock used</h2>
                  <p className="card-subtitle">
                    Package quantities given during the selected month.
                  </p>
                </div>
                <span className="card-icon">
                  <AppIcon name="stock" size={20} />
                </span>
              </header>
              <div className="table-wrap">
                <table className="table-compact">
                  <thead>
                    <tr>
                      <th scope="col">Item</th>
                      <th scope="col" className="is-right">
                        Quantity used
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
                        <td className="is-right cell-strong">
                          {report.stockUsed[item]}
                        </td>
                        <td>{ITEM_UNITS[item]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section className="card">
            <header className="card-header">
              <div>
                <h2 className="card-title">Eligible families not served</h2>
                <p className="card-subtitle">
                  Eligible households still waiting for ration in {month}.
                </p>
              </div>
              <span className="badge badge-neutral">
                {notServedRows.length} waiting
              </span>
            </header>

            {notServedRows.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">
                  <AppIcon name="check" size={22} />
                </span>
                <p className="empty-title">No eligible families are waiting for ration</p>
                <p className="empty-text">
                  Every eligible family registered for this month has received its
                  ration.
                </p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="table-compact">
                  <thead>
                    <tr>
                      <th scope="col">Family name</th>
                      <th scope="col">CNIC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {notServedRows.map((row) => (
                      <tr key={row.key}>
                        <td className="cell-strong">{row.name}</td>
                        <td className="cell-mono">{row.maskedCnic}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}
    </main>
  );
}

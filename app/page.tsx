import Link from "next/link";
import { AppIcon } from "./_components/icons";
import PackageTable from "./_components/PackageTable";

const QUICK_LINKS = [
  {
    href: "/families",
    title: "Register families",
    text: "Add household details and see eligibility status.",
    icon: "families" as const,
  },
  {
    href: "/stock",
    title: "Manage stock",
    text: "Add incoming ration and monitor low-stock items.",
    icon: "stock" as const,
  },
  {
    href: "/distribution",
    title: "Give ration",
    text: "Record a monthly handout and print the slip details.",
    icon: "distribution" as const,
  },
  {
    href: "/report",
    title: "Monthly report",
    text: "Review totals by area and download the CSV.",
    icon: "report" as const,
  },
];

export default function Home() {
  return (
    <main className="page-content">
      <section className="hero-card">
        <div className="hero-copy">
          <p className="hero-eyebrow">
            <AppIcon name="heart" size={15} />
            Welfare Desk · Karachi
          </p>
          <h1 className="hero-title">Ration Desk Dashboard</h1>
          <p className="hero-text">
            A clear workspace for registering families, tracking stock, recording
            monthly ration handouts, and reviewing the support given each month.
          </p>
          <div className="hero-actions">
            <Link href="/distribution" className="btn btn-light">
              <AppIcon name="distribution" size={17} />
              Start distribution
            </Link>
            <Link href="/families" className="btn btn-outline-light">
              <AppIcon name="families" size={17} />
              Register a family
            </Link>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <AppIcon name="heart" size={58} />
        </div>
      </section>

      <section className="stats-grid" aria-label="Desk overview">
        <article className="stat-card">
          <span className="stat-icon">
            <AppIcon name="families" size={21} />
          </span>
          <div>
            <p className="stat-value">5</p>
            <p className="stat-label">Service areas</p>
            <p className="stat-hint">Covered by the desk</p>
          </div>
        </article>
        <article className="stat-card">
          <span className="stat-icon is-green">
            <AppIcon name="stock" size={21} />
          </span>
          <div>
            <p className="stat-value">5</p>
            <p className="stat-label">Ration items</p>
            <p className="stat-hint">Tracked with units</p>
          </div>
        </article>
        <article className="stat-card">
          <span className="stat-icon is-amber">
            <AppIcon name="distribution" size={21} />
          </span>
          <div>
            <p className="stat-value">2</p>
            <p className="stat-label">Package sizes</p>
            <p className="stat-hint">Small and Large</p>
          </div>
        </article>
        <article className="stat-card">
          <span className="stat-icon is-navy">
            <AppIcon name="report" size={21} />
          </span>
          <div>
            <p className="stat-value">Monthly</p>
            <p className="stat-label">Reporting cycle</p>
            <p className="stat-hint">With CSV export</p>
          </div>
        </article>
      </section>

      <div className="content-grid">
        <section className="card">
          <header className="card-header">
            <div>
              <h2 className="card-title">Quick actions</h2>
              <p className="card-subtitle">Go straight to the desk task you need.</p>
            </div>
          </header>
          <div className="quick-list">
            {QUICK_LINKS.map((link) => (
              <Link href={link.href} className="quick-link" key={link.href}>
                <span className="quick-link-icon">
                  <AppIcon name={link.icon} size={19} />
                </span>
                <span>
                  <span className="quick-link-title">
                    {link.title}
                    <AppIcon name="arrowRight" size={14} />
                  </span>
                  <span className="quick-link-text">{link.text}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="card">
          <header className="card-header">
            <div>
              <h2 className="card-title">Desk workflow</h2>
              <p className="card-subtitle">Four simple steps for each ration cycle.</p>
            </div>
          </header>
          <ol className="steps-list">
            <li className="step-item">
              <span className="step-number">1</span>
              <div>
                <p className="step-title">Register the family</p>
                <p className="step-text">
                  Record CNIC, area, household size and monthly income.
                </p>
              </div>
            </li>
            <li className="step-item">
              <span className="step-number">2</span>
              <div>
                <p className="step-title">Add incoming stock</p>
                <p className="step-text">
                  Keep flour, rice, sugar, oil and daal quantities up to date.
                </p>
              </div>
            </li>
            <li className="step-item">
              <span className="step-number">3</span>
              <div>
                <p className="step-title">Distribute ration</p>
                <p className="step-text">
                  Give the correct package and record the volunteer name on the slip.
                </p>
              </div>
            </li>
            <li className="step-item">
              <span className="step-number">4</span>
              <div>
                <p className="step-title">Review the month</p>
                <p className="step-text">
                  Check families served, stock used and pending eligible families.
                </p>
              </div>
            </li>
          </ol>
        </section>
      </div>

      <section className="card">
        <header className="card-header">
          <div>
            <h2 className="card-title">Ration packages at a glance</h2>
            <p className="card-subtitle">
              Every eligible family receives the package that matches its size.
            </p>
          </div>
          <span className="badge badge-info">R13</span>
        </header>
        <PackageTable />
      </section>
    </main>
  );
}

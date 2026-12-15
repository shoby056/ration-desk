import { ITEMS, ITEM_UNITS, PACKAGES } from "@/lib/ration-desk";

const PACKAGE_ROWS = [
  { pkg: PACKAGES.small, familySize: "1 to 4 members" },
  { pkg: PACKAGES.large, familySize: "5 or more members" },
];

/** R13 package quantities table shared by the dashboard and stock page. */
export default function PackageTable() {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">Package</th>
            <th scope="col">Family size</th>
            {ITEMS.map((item) => (
              <th scope="col" className="is-right" key={item}>
                {item} ({ITEM_UNITS[item]})
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PACKAGE_ROWS.map(({ pkg, familySize }) => (
            <tr key={pkg.name}>
              <td>
                <span className="badge badge-info">{pkg.name}</span>
              </td>
              <td>{familySize}</td>
              {ITEMS.map((item) => (
                <td className="is-right cell-strong" key={item}>
                  {pkg.items[item]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

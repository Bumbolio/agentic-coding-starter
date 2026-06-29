import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

// Top nav, desktop-first (DESIGN.md §2): app name left, primary-section tabs.
// No hamburger, no sidebar (anti-reference: not Jira). Active tab and focus
// are both visible (a11y floor §5 — focus never removed without replacement).
// Phase 5 adds the signed-in identity + logout on the right.

const tabs = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/orders/new", label: "New Order", end: false },
  { to: "/review", label: "Review Queue", end: false },
];

export function Nav() {
  const { user, logout } = useAuth();

  return (
    <header className="border-b border-gray-300 bg-white shadow-sm">
      <nav
        aria-label="Primary"
        className="mx-auto flex max-w-6xl items-center gap-8 px-6"
      >
        <span className="py-4 text-lg font-semibold text-gray-900">
          Commercial Property Inspections
        </span>
        <ul className="flex gap-1">
          {tabs.map((tab) => (
            <li key={tab.to}>
              <NavLink
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  [
                    "inline-block rounded-md px-3 py-2 text-sm font-medium",
                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700",
                    isActive
                      ? "bg-blue-700 text-white"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
                  ].join(" ")
                }
              >
                {tab.label}
              </NavLink>
            </li>
          ))}
        </ul>

        {user && (
          <div className="ml-auto flex items-center gap-4">
            <span className="text-sm text-gray-600">
              Signed in as{" "}
              <span className="font-medium text-gray-900">{user.name}</span>{" "}
              <span className="text-gray-500">({user.role})</span>
            </span>
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded-md px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            >
              Sign out
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}

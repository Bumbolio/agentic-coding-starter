import React from "react";
import ReactDOM from "react-dom/client";
import {
  createBrowserRouter,
  RouterProvider,
  Outlet,
} from "react-router-dom";
import { Nav } from "./components/Nav";
import { Dashboard } from "./pages/Dashboard";
import { NewOrder } from "./pages/NewOrder";
import { InspectionForm } from "./pages/InspectionForm";
import { ReviewQueue } from "./pages/ReviewQueue";
import { ReviewDetail } from "./pages/ReviewDetail";
import { Login } from "./pages/Login";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import "./index.css";

// Routes mirror DESIGN.md §2's IA exactly. /orders/:id is the inspection form
// (Phase 2). /review (Phase 4) is Kelly's queue of submitted inspections;
// /review/:id is the per-order review-and-decide page.
function Layout() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Nav />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

function ComingSoon({ title }: { title: string }) {
  return (
    <div className="rounded-md bg-white p-8 text-gray-600 shadow-sm">
      <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
      <p className="mt-2">This screen ships in a later phase.</p>
    </div>
  );
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "orders/new", element: <NewOrder /> },
      { path: "orders/:id", element: <InspectionForm /> },
      { path: "review", element: <ReviewQueue /> },
      { path: "review/:id", element: <ReviewDetail /> },
      { path: "*", element: <ComingSoon title="Page not found" /> },
    ],
  },
]);

// Auth gate (Phase 5). Until the on-load session check resolves we show nothing
// (avoids flashing the login screen at a returning user); then either the login
// screen or the full app. The router only mounts for authenticated users.
function Gate() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 text-gray-500">
        Loading…
      </div>
    );
  }
  if (!user) return <Login />;
  return <RouterProvider router={router} />;
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthProvider>
      <Gate />
    </AuthProvider>
  </React.StrictMode>,
);

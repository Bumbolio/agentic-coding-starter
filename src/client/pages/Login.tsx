import { useEffect, useState, type FormEvent } from "react";
import { listUsers, AccessDeniedError, type User } from "../api";
import { useAuth } from "../auth/AuthContext";

// Phase 5 login. Two inputs: pick which seeded identity you are, then enter the
// shared access code. No password per identity — the code is the gate (model
// chosen with the developer). On success the AuthProvider swaps in the app, so
// this component just calls login() and surfaces any error.

export function Login() {
  const { login } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    listUsers()
      .then((u) => {
        if (!active) return;
        setUsers(u);
        if (u[0]) setUserId(u[0].id);
      })
      .catch(() => {
        if (active) setError("Could not load sign-in options. Refresh to retry.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!userId) {
      setError("Choose who you are.");
      return;
    }
    if (!code.trim()) {
      setError("Enter the access code.");
      return;
    }
    setSubmitting(true);
    try {
      await login(code.trim(), userId);
      // Success: the provider now has a user and renders the app over us.
    } catch (err) {
      setError(
        err instanceof AccessDeniedError
          ? "Incorrect access code."
          : err instanceof Error
            ? err.message
            : "Sign-in failed.",
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
      <div className="w-full max-w-sm">
        <h1 className="mb-1 text-center text-xl font-semibold text-gray-900">
          Commercial Property Inspections
        </h1>
        <p className="mb-6 text-center text-sm text-gray-600">
          Choose your name and enter the access code to continue.
        </p>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-md bg-red-100 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-300"
          >
            {error}
          </p>
        )}

        <form
          onSubmit={onSubmit}
          noValidate
          className="space-y-5 rounded-md bg-white p-6 shadow-sm ring-1 ring-gray-300"
        >
          <div>
            <label
              htmlFor="login-user"
              className="block text-sm font-medium text-gray-900"
            >
              I am
            </label>
            <select
              id="login-user"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-base shadow-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
            >
              {users.length === 0 && <option value="">Loading…</option>}
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="login-code"
              className="block text-sm font-medium text-gray-900"
            >
              Access code
            </label>
            <input
              id="login-code"
              type="password"
              value={code}
              autoComplete="off"
              onChange={(e) => setCode(e.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-base shadow-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 disabled:opacity-60"
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}

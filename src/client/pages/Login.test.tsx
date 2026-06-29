import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Login } from "./Login";
import { AuthProvider } from "../auth/AuthContext";

// Phase 5 login. The shared access code gates the app; the user picks a seeded
// identity. These tests drive the real AuthProvider (so login() flows through
// it) with fetch stubbed by URL: /me answers "not signed in", /users feeds the
// picker, /login is what we assert against.

const USERS = [
  { id: "user-jeff", name: "Jeff", role: "Admin" },
  { id: "user-john", name: "John", role: "Inspector" },
  { id: "user-kelly", name: "Kelly", role: "Underwriter" },
];

type MockResponse = { ok: boolean; status: number; json: () => Promise<unknown> };

function stubFetch(loginResponse: MockResponse) {
  const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
    if (url === "/api/auth/me")
      return { ok: false, status: 401, json: async () => ({}) };
    if (url === "/api/auth/users")
      return { ok: true, status: 200, json: async () => ({ users: USERS }) };
    if (url === "/api/auth/login") return loginResponse;
    throw new Error(`unexpected fetch: ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderLogin() {
  return render(
    <AuthProvider>
      <Login />
    </AuthProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("Login", () => {
  it("offers the seeded identities and posts the chosen one with the code", async () => {
    const fetchMock = stubFetch({
      ok: true,
      status: 200,
      json: async () => ({ user: USERS[2] }),
    });
    const user = userEvent.setup();
    renderLogin();

    // Picker is populated from /api/auth/users.
    await screen.findByRole("option", { name: /Kelly \(Underwriter\)/i });

    await user.selectOptions(screen.getByLabelText(/i am/i), "user-kelly");
    await user.type(screen.getByLabelText(/access code/i), "letmein");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    const loginCall = fetchMock.mock.calls.find((c) => c[0] === "/api/auth/login");
    expect(loginCall).toBeDefined();
    const init = loginCall![1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({
      code: "letmein",
      userId: "user-kelly",
    });
  });

  it("shows an error when the access code is rejected", async () => {
    stubFetch({ ok: false, status: 401, json: async () => ({}) });
    const user = userEvent.setup();
    renderLogin();

    await screen.findByRole("option", { name: /Jeff \(Admin\)/i });
    await user.type(screen.getByLabelText(/access code/i), "wrong");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(
      await screen.findByText(/incorrect access code/i),
    ).toBeInTheDocument();
  });
});

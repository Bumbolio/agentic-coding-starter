import { Hono } from "hono";
import type { Env } from "./types";

const app = new Hono<{ Bindings: Env }>();

app.get("/", (c) => {
  return c.html(
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Windsor Board</title>
        <link rel="stylesheet" href="/styles.css" />
      </head>
      <body class="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans">
        <main class="mx-auto max-w-2xl px-4 py-12">
          <h1 class="text-3xl font-semibold">Hello, Windsor</h1>
          <p class="mt-4 text-slate-500 dark:text-slate-400">
            The community board is coming soon.
          </p>
          <p class="mt-8">
            <span class="inline-block rounded-md bg-teal-600 px-3 py-2 text-white">
              teal-600
            </span>
          </p>
        </main>
      </body>
    </html>,
  );
});

export default app;

import { useAir } from "@/lib/clearair/context";
import { demoAir } from "@/lib/clearair/data";
import { AssistantPage } from "@/components/clearair/assistant";
import { Dashboard } from "@/components/clearair/dashboard";
import { RoutinePage } from "@/components/clearair/pages";
import { Shell } from "@/components/clearair/shell";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  useAir: vi.fn(),
  fetch: vi.fn(),
  getSession: vi.fn(),
}));

vi.mock("@/lib/clearair/context", () => ({ useAir: mocks.useAir }));
vi.mock("@/lib/clearair/ai.functions", () => ({ generateRoutine: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getSession: mocks.getSession } },
}));
vi.mock("@tanstack/react-start", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-start")>();
  return { ...actual, useServerFn: (serverFn: unknown) => serverFn };
});

type AirContext = ReturnType<typeof useAir>;

const contextValue = {
  air: demoAir("New Delhi"),
  user: null,
  loading: false,
  occupation: "Office worker",
  setOccupation: vi.fn(),
  changeCity: vi.fn().mockResolvedValue(undefined),
  refresh: vi.fn().mockResolvedValue(undefined),
  alerts: { aqi: true, pm25: true, weather: true, routine: true },
  setAlerts: vi.fn(),
  savePreferences: vi.fn(),
  actions: [],
  logAction: vi.fn(),
  household: [],
  addMember: vi.fn(),
  removeMember: vi.fn(),
  threads: [{ id: "thread-1", title: "New conversation", messages: [] }],
  setThreads: vi.fn(),
  dark: false,
  setDark: vi.fn(),
} satisfies AirContext;

function createTestRouter(initialPath: "/" | "/assistant" | "/routine") {
  const rootRoute = createRootRoute({
    component: () => (
      <Shell>
        <Outlet />
      </Shell>
    ),
  });
  const dashboardRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: Dashboard,
  });
  const assistantRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/assistant",
    component: () => <AssistantPage threadId="thread-1" />,
  });
  const routineRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/routine",
    component: RoutinePage,
  });
  const routeTree = rootRoute.addChildren([dashboardRoute, assistantRoute, routineRoute]);

  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
}

async function renderApp(path: "/" | "/assistant" | "/routine" = "/") {
  const router = createTestRouter(path);
  await router.load();
  return render(<RouterProvider router={router} />);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.useAir.mockReturnValue(contextValue);
  mocks.getSession.mockResolvedValue({
    data: { session: { access_token: "test-access-token" } },
  });
  vi.stubGlobal("fetch", mocks.fetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ClearAir application", () => {
  it("renders dashboard air readings and supports an accessible city search", async () => {
    const user = userEvent.setup();
    await renderApp("/");

    expect(screen.getByRole("heading", { name: "A clearer picture of your day." })).toBeVisible();
    expect(screen.getByText("Fine particles · PM2.5")).toBeVisible();
    expect(screen.getByText("Coarse particles · PM10")).toBeVisible();
    expect(screen.getByText("AIR QUALITY INDEX")).toBeVisible();
    expect(screen.getByText("Indicative PM-based AQI")).toBeVisible();

    await user.click(screen.getByRole("button", { name: /New Delhi, India/ }));
    const dialog = screen.getByRole("dialog", { name: "Your location" });
    const cityInput = within(dialog).getByLabelText("City or Indian PIN code");
    await user.clear(cityInput);
    await user.type(cityInput, "Mumbai");
    await user.click(within(dialog).getByRole("button", { name: "Update location" }));

    await waitFor(() => expect(contextValue.changeCity).toHaveBeenCalledWith("Mumbai"));
  });

  it("renders the routine planner and lets users select a lifestyle profile", async () => {
    const user = userEvent.setup();
    await renderApp("/routine");

    expect(screen.getByRole("heading", { name: "A healthier rhythm for your day." })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Personalize your routine" })).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Activities & preferences" })).toBeVisible();

    const lifestyle = screen.getByRole("combobox", { name: "Your lifestyle" });
    expect(lifestyle).toBeVisible();
    await user.click(lifestyle);
    await user.click(await screen.findByRole("option", { name: "Student" }));
    expect(contextValue.setOccupation).toHaveBeenCalledWith("Student");
  });

  it("renders the assistant chat accessibly and sends the air and lifestyle context", async () => {
    const user = userEvent.setup();
    const authenticatedContext = {
      ...contextValue,
      user: {
        id: "user-1",
        app_metadata: {},
        user_metadata: {},
        aud: "authenticated",
        created_at: "2026-01-01T00:00:00.000Z",
      },
      occupation: "Student",
    } satisfies AirContext;
    mocks.useAir.mockReturnValue(authenticatedContext);
    mocks.fetch.mockResolvedValue(
      new Response(
        'data: {"type":"response.output_text.delta","delta":"Take care today."}\n\n' +
          'data: {"type":"response.completed"}\n\n',
        { headers: { "Content-Type": "text/event-stream" } },
      ),
    );

    await renderApp("/assistant");

    expect(screen.getByRole("heading", { name: "What’s on your mind today?" })).toBeVisible();
    const message = screen.getByRole("textbox", { name: "Message ClearAir Assistant" });
    await user.type(message, "How should I plan my commute?");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() =>
      expect(mocks.fetch).toHaveBeenCalledWith("/api/assistant", expect.anything()),
    );
    const request = mocks.fetch.mock.calls[0]?.[1] as RequestInit;
    const body = JSON.parse(String(request.body)) as {
      messages: { role: string; content: string }[];
      context: Record<string, unknown>;
    };
    expect(body.messages).toContainEqual({
      role: "user",
      content: "How should I plan my commute?",
    });
    expect(body.context).toEqual({
      city: "New Delhi",
      aqi: 286,
      pm25: 109,
      pm10: 206,
      source: "Illustrative demo · not current measurements",
      occupation: "Student",
    });
  });
});

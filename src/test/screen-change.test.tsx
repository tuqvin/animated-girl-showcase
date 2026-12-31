import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LoveExperience } from "@/components/love/LoveExperience";

/**
 * The preview's own scrollTo hands back a promise. An effect that returns one
 * makes React throw "destroy is not a function" the next time it re-runs, which
 * took the whole app down on every screen change.
 */
describe("Moving between screens", () => {
  const decode = HTMLImageElement.prototype.decode;

  beforeEach(() => {
    // jsdom has no image decoding; the app only needs the promise to settle.
    HTMLImageElement.prototype.decode = () => Promise.resolve();
    vi.spyOn(window, "scrollTo").mockImplementation(
      () => Promise.resolve() as unknown as void,
    );
  });

  afterEach(() => {
    HTMLImageElement.prototype.decode = decode;
    vi.restoreAllMocks();
  });

  it("still shows the next screen when scrollTo returns a promise", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LoveExperience />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Create Your Portrait" }));

    expect(screen.queryByText("This page didn't load")).toBeNull();
    await screen.findByText(/Let’s create something beautiful/, {}, { timeout: 6000 });
  });
});

// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnimatedNumber } from "./animated-number";

let reduced = false;
const listeners = new Set<() => void>();
const preference = {
  get matches() { return reduced; },
  addListener(listener: () => void) { listeners.add(listener); },
  removeListener(listener: () => void) { listeners.delete(listener); },
  addEventListener(_type: string, listener: () => void) { listeners.add(listener); },
  removeEventListener(_type: string, listener: () => void) { listeners.delete(listener); },
};
const english = (value: number) => new Intl.NumberFormat("en-US").format(value);
function preferReducedMotion(value: boolean) {
  act(() => { reduced = value; listeners.forEach(listener => listener()); });
}
function visibleNumber() {
  return screen.getByText((_text, element) => element?.getAttribute("aria-hidden") === "true");
}

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => preference);
  preferReducedMotion(false);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("animated record totals", () => {
  it("starts at the actual total, with one static accessible copy", () => {
    render(<AnimatedNumber value={1250} format={english} />);
    expect(screen.getByText("1,250", { selector: ".sr-only" })).toBeTruthy();
    expect(visibleNumber().textContent).toBe("1,250");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("updates the accessible total immediately and settles on the latest change", async () => {
    const view = render(<AnimatedNumber value={12} format={english} />);
    view.rerender(<AnimatedNumber value={64} format={english} />);
    expect(screen.getByText("64", { selector: ".sr-only" })).toBeTruthy();
    expect(visibleNumber().textContent).toBe("12");
    view.rerender(<AnimatedNumber value={27} format={english} />);
    expect(screen.getByText("27", { selector: ".sr-only" })).toBeTruthy();
    await waitFor(() => expect(visibleNumber().textContent).toBe("27"), { timeout: 1500 });
  });

  it("applies reduced motion immediately, including a preference change during playback", async () => {
    const view = render(<AnimatedNumber value={12} format={english} />);
    view.rerender(<AnimatedNumber value={98} format={english} />);
    preferReducedMotion(true);
    await waitFor(() => expect(visibleNumber().textContent).toBe("98"));
    view.rerender(<AnimatedNumber value={26} format={english} />);
    expect(visibleNumber().textContent).toBe("26");
  });

  it.each([
    ["ru-RU", "1,25"],
    ["en-US", "1.25"],
    ["it-IT", "1,25"],
  ])("keeps fractional %s values correctly formatted", (locale, expected) => {
    const format = (value: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
    render(<AnimatedNumber value={1.25} format={format} fractionDigits={2} />);
    expect(visibleNumber().textContent).toBe(expected);
    expect(screen.getByText(expected, { selector: ".sr-only" })).toBeTruthy();
  });

  it("changes formatting without resetting a correct value", async () => {
    const view = render(<AnimatedNumber value={1250} format={english} />);
    view.rerender(<AnimatedNumber value={1250} format={value => new Intl.NumberFormat("ru-RU").format(value)} />);
    await waitFor(() => expect(visibleNumber().textContent).toBe("1 250"));
  });
});

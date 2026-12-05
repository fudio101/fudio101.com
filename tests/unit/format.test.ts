import { describe, expect, it } from "vitest";
import { formatDateRange, formatDuration } from "../../src/lib/format";

describe("formatDateRange", () => {
  it("shows a finished role as month-year to month-year", () => {
    expect(formatDateRange("2025-09", "2025-12")).toBe("Sep 2025 – Dec 2025");
  });

  it("shows a role without an end date as ongoing", () => {
    expect(formatDateRange("2026-01")).toBe("Jan 2026 – Present");
  });
});

describe("formatDuration", () => {
  // Expected values are what LinkedIn shows for the same roles: both the
  // start and the end month count.
  it("counts both the first and the last month", () => {
    expect(formatDuration("2025-09", "2025-12")).toBe("4 mos");
  });

  it("splits long spans into years and months", () => {
    expect(formatDuration("2023-11", "2025-08")).toBe("1 yr 10 mos");
  });

  it("measures an ongoing role up to today", () => {
    expect(formatDuration("2026-01", undefined, new Date(2026, 11, 5))).toBe("1 yr");
  });

  it("uses the singular for one month", () => {
    expect(formatDuration("2025-08", "2025-08")).toBe("1 mo");
  });
});

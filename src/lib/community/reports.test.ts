import { describe, expect, it } from "vitest";

import { availableReports, type ReportKind } from "./reports";

const none = new Set<ReportKind>();

describe("availableReports", () => {
  it("offers every report to other people", () => {
    expect(availableReports({ isOwner: false, sentRecently: none })).toEqual([
      "confirmed",
      "not_found",
      "wrong_species",
    ]);
  });

  it("lets the owner only confirm", () => {
    expect(availableReports({ isOwner: true, sentRecently: none })).toEqual(["confirmed"]);
  });

  it("hides the kinds already sent in the last 24 h", () => {
    expect(availableReports({ isOwner: false, sentRecently: new Set(["not_found"]) })).toEqual([
      "confirmed",
      "wrong_species",
    ]);
    expect(availableReports({ isOwner: true, sentRecently: new Set(["confirmed"]) })).toEqual([]);
  });
});

import { describe, it, expect } from "vitest";
import { toMinor } from "./types";
describe("KES entry", () => {
    it("preserves cents exactly", () => {
        expect(toMinor("0.29")).toBe(29);
        expect(toMinor("1000.01")).toBe(100001);
        expect(toMinor("12.1")).toBe(1210);
    });
    it("rejects ambiguity, excess precision and unsafe values", () => {
        for (const s of [
            "-1",
            "1.001",
            "1e3",
            "1,000",
            "NaN",
            "1000000000000000",
        ])
            expect(() => toMinor(s)).toThrow();
    });
});

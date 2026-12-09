import { describe, it, expect } from "vitest";
import { getApiErrorMessage } from "./apiError";

describe("getApiErrorMessage", () => {
    it("reads the normal error field", () => {
        const error = { response: { data: { error: "Link expired" } } };
        expect(getApiErrorMessage(error)).toBe("Link expired");
    });

    it("reads the first validation message", () => {
        const error = {
            response: { data: { ownerEmail: "invalid email format" } }
        };
        expect(getApiErrorMessage(error)).toBe("invalid email format");
    });

    it("explains a network problem", () => {
        expect(getApiErrorMessage({ request: {} })).toMatch(/cannot reach/i);
    });

    it("falls back when nothing is known", () => {
        expect(getApiErrorMessage({}, "Oops")).toBe("Oops");
    });
});
import { describe, expect, it } from "vitest";
import { calculateRobuxPurchase } from "./robux";

describe("calculateRobuxPurchase", () => {
  it("converts 150,000 VND at 150 VND per Robux into 1,000 Robux", () => {
    expect(calculateRobuxPurchase(150_000, 150)).toEqual({
      robuxAmount: 1_000,
      totalPrice: 150_000,
      unusedAmount: 0,
    });
  });

  it("charges only for whole Robux when the entered amount has a remainder", () => {
    expect(calculateRobuxPurchase(150_500, 150)).toEqual({
      robuxAmount: 1_003,
      totalPrice: 150_450,
      unusedAmount: 50,
    });
  });

  it("rejects invalid rates and amounts below the rate", () => {
    expect(calculateRobuxPurchase(100, 150)).toBeNull();
    expect(calculateRobuxPurchase(1_000, 0)).toBeNull();
  });
});
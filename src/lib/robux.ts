export type RobuxPurchaseQuote = {
  robuxAmount: number;
  totalPrice: number;
  unusedAmount: number;
};

export const calculateRobuxPurchase = (amount: number, rate: number): RobuxPurchaseQuote | null => {
  if (!Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(rate) || rate <= 0) {
    return null;
  }

  const robuxAmount = Math.floor(amount / rate);
  if (robuxAmount < 1) return null;

  const totalPrice = robuxAmount * rate;
  if (!Number.isSafeInteger(totalPrice)) return null;

  return {
    robuxAmount,
    totalPrice,
    unusedAmount: amount - totalPrice,
  };
};
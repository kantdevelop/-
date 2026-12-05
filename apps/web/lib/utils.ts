export { cn } from "cn"

// List price shown struck through while the promo is running.
export const LIST_PRICE = 5000;

// Price every bot sells for during the current promo.
export const PROMO_PRICE = 2000;
export const PROMO_LABEL = 'Pre-Christmas promo';

export const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`;

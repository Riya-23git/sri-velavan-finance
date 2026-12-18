import type { AutoCategory, VehicleCondition } from './types';

export type CalcLogin = { name: string; mobile: string };
export type CalcInputs = { category: AutoCategory['category']; vehicleCondition?: VehicleCondition; vehiclePrice: number; downPayment: number; tenureMonths: number };
/** Router state: carries the loan details from the calculator to the login page and back. `show` = show the EMI straight away */
export type CalcState = { calc?: CalcInputs; show?: boolean };

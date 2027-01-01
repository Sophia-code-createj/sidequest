import { createContext, useContext } from "react";

export const availabilityOptions = [
  "Weekday afternoons",
  "Weekday evenings",
  "Weekend mornings",
  "Weekend afternoons",
];
export const AppearanceContext = createContext(null);
export function useAppearance() {
  return useContext(AppearanceContext);
}

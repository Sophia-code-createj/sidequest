import useStoredState from "../hooks/useStoredState";
import { AppearanceContext, availabilityOptions } from "./context";

const defaults = { photo: "", availability: [] };
const isAppearance = (value) =>
  value &&
  typeof value.photo === "string" &&
  value.photo.length <= 1_500_000 &&
  (value.photo === "" ||
    value.photo === "initials" ||
    /^data:image\/(png|jpeg);base64,/.test(value.photo)) &&
  Array.isArray(value.availability) &&
  value.availability.every((item) => availabilityOptions.includes(item));

export function AppearanceProvider({ accountId, children }) {
  const [appearance, saveAppearance] = useStoredState(
    `sidequest-appearance-${accountId}`,
    defaults,
    isAppearance,
  );
  return (
    <AppearanceContext.Provider value={{ appearance, saveAppearance }}>
      {children}
    </AppearanceContext.Provider>
  );
}

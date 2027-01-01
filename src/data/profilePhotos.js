// Public project-owner portrait supplied for this profile in the existing directory.
// This is presentation content only; authentication/permissions use Supabase IDs.
export function profilePhoto(person) {
  return person?.id === "5" && person?.name === "Sophia Jia"
    ? "/images/sophia-jia.png"
    : "";
}

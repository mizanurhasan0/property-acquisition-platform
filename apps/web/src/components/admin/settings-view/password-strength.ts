/** Rough strength estimate for the hint only; the API enforces the real rule (min 12 characters). */
export function passwordStrength(pw: string): { score: 0 | 1 | 2 | 3; label: string } {
  if (!pw) return { score: 0, label: "" };
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  let s = 0;
  if (pw.length >= 12) s = 1;
  if (pw.length >= 12 && classes >= 3) s = 2;
  if (pw.length >= 16 && classes >= 3) s = 3;
  return {
    score: s as 0 | 1 | 2 | 3,
    label:
      pw.length < 12
        ? `${12 - pw.length} more character${12 - pw.length === 1 ? "" : "s"} needed`
        : ["", "Acceptable", "Good", "Strong"][s],
  };
}

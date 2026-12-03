export const supportEmail = "info@velloxtech.com";
export const supportCategories = ["Bug report", "Account and sign-in", "Course or answer correction", "Other"] as const;
export const supportLimits = { summary: 100, location: 160, details: 1400 } as const;

export function supportReportText(location: string, details: string) {
  return (location ? "Page or feature: " + location + "\n\n" : "") + details;
}

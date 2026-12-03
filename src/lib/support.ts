export const supportEmail = "info@velloxtech.com";
export const supportCategories = ["Bug report", "Account and sign-in", "Course or answer correction", "Other"] as const;
export const supportLimits = { summary: 100, location: 160, details: 1400, minimumWords: 15 } as const;

export function countSupportWords(text: string) {
  return text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:[’'-][\p{L}\p{M}\p{N}]+)*/gu)?.length ?? 0;
}

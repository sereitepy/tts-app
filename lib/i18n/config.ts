import { getRequestConfig } from "next-intl/server";

export const locales = ["en", "km"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = (await requestLocale) ?? defaultLocale;

  let messages;
  if (locale === "km") {
    messages = (await import("../../km.json")).default;
  } else {
    messages = (await import("../../en.json")).default;
  }

  return { locale, messages };
});

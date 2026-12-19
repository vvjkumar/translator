export type Lang = "en" | "pl" | "de" | "es";
export const LANGS: Record<Lang, { name: string; english: string; tr: string; listen: string }> = {
  en: { name: "English", english: "English", tr: "Translation", listen: "Please go ahead. I am translating as you speak." },
  pl: { name: "Polski", english: "Polish", tr: "Tłumaczenie", listen: "Proszę mówić. Tłumaczę na bieżąco." },
  de: { name: "Deutsch", english: "German", tr: "Übersetzung", listen: "Bitte sprechen Sie. Ich übersetze live." },
  es: { name: "Español", english: "Spanish", tr: "Traducción", listen: "Hable, por favor. Traduzco en directo." },
};
export const ORDER: Lang[] = ["en", "pl", "de", "es"];

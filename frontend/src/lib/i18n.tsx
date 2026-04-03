"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { en } from "./locales/en";
import { zh } from "./locales/zh";

export type Locale = "en" | "zh";

const dictionaries = { en, zh };

export type Dictionary = typeof dictionaries.en;

interface I18nContextValue {
  locale: Locale;
  t: Dictionary;
  toggleLocale: () => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("locale") as Locale) || "zh";
    }
    return "zh";
  });

  const toggleLocale = useCallback(() => {
    setLocale((prev) => {
      const next = prev === "en" ? "zh" : "en";
      localStorage.setItem("locale", next);
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
    document.title = locale === "zh"
      ? "基因组坐标转换 - Genome Liftover"
      : "Genome Liftover - Reference Assembly Converter";
  }, [locale]);

  const value: I18nContextValue = {
    locale,
    t: dictionaries[locale],
    toggleLocale,
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

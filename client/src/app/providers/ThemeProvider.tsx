import { useEffect } from "react";

import { useThemeStore } from "@/store/theme.store";

interface Props {
  children: React.ReactNode;
}

const THEME_COLORS = {
  light: "#2563eb",
  dark: "#0f172a",
} as const;

export const ThemeProvider = ({ children }: Props) => {
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    const root = document.documentElement;
    const themeColorMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );

    const themeColorMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );

    const applyTheme = () => {
      let resolvedTheme: "light" | "dark";

      if (theme === "system") {
        resolvedTheme = window.matchMedia("(prefers-color-scheme: dark)")
          .matches
          ? "dark"
          : "light";
      } else {
        resolvedTheme = theme === "dark" ? "dark" : "light";
      }

      root.setAttribute("data-theme", theme);
      root.style.colorScheme = resolvedTheme;

      if (themeColorMeta) {
        themeColorMeta.setAttribute("content", THEME_COLORS[resolvedTheme]);
      }
    };

    applyTheme();

    if (theme !== "system") return;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", applyTheme);

    return () => {
      media.removeEventListener("change", applyTheme);
    };
  }, [theme]);

  return children;
};

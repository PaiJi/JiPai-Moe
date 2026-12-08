import { defineConfig } from "astro/config";
import expressiveCode from "astro-expressive-code";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

// https://astro.build/config
export default defineConfig({
  site: "https://www.jipai.moe",
  integrations: [
    expressiveCode({
      themes: ["github-light"],
      defaultProps: {
        frame: "code",
      },
      styleOverrides: {
        borderRadius: "0.625rem",
        borderColor: "#e2e8f0",
        codeBackground: "#f8fafc",
        codePaddingBlock: "0.875rem",
        codePaddingInline: "1.125rem",
        codeFontSize: "0.85rem",
        codeLineHeight: "1.65",
        frames: {
          frameBoxShadowCssValue: "none",
          editorTabBarBackground: "#f1f5f9",
          editorTabBarBorderBottomColor: "#e2e8f0",
          editorActiveTabBackground: "#f8fafc",
          editorActiveTabIndicatorTopColor: "#78abe6",
          editorActiveTabIndicatorBottomColor: "transparent",
          inlineButtonForeground: "#64748b",
          inlineButtonBackground: "#64748b",
          inlineButtonBackgroundIdleOpacity: "0",
          inlineButtonBackgroundHoverOrFocusOpacity: "0.1",
          inlineButtonBackgroundActiveOpacity: "0.16",
          inlineButtonBorderOpacity: "0",
          tooltipSuccessBackground: "#1e293b",
          tooltipSuccessForeground: "#ffffff",
          copyIcon:
            'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'black\' stroke-width=\'1.75\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Crect width=\'14\' height=\'14\' x=\'8\' y=\'8\' rx=\'2\' ry=\'2\'/%3E%3Cpath d=\'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\'/%3E%3C/svg%3E")',
        },
      },
    }),
    mdx(),
    sitemap(),
    react(),
  ],
  devToolbar: {
    enabled: false,
  },
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      preserveSymlinks: true,
    },
  },
});

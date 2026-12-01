import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";

export default defineConfig({
  site: "https://smtp-relay.loopingz.com",
  integrations: [
    starlight({
      title: "smtp-relay",
      logo: { src: "./src/assets/smtp-relay-mark.svg" },
      favicon: "/favicon.svg",
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/loopingz/smtp-relay"
        }
      ],
      // Dark only: drop any stored or OS light preference before first paint.
      head: [
        {
          tag: "script",
          content:
            "try{localStorage.removeItem('starlight-theme')}catch(e){}document.documentElement.dataset.theme='dark';"
        }
      ],
      components: { ThemeSelect: "./src/components/ThemeSelect.astro" },
      customCss: [
        "@fontsource/space-grotesk/500.css",
        "@fontsource/space-grotesk/700.css",
        "@fontsource/inter/400.css",
        "@fontsource/inter/600.css",
        "@fontsource/jetbrains-mono/400.css",
        "./src/styles/brand.css"
      ]
    })
  ]
});

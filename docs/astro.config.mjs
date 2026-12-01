import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import starlightLinksValidator from "starlight-links-validator";

export default defineConfig({
  site: "https://smtp-relay.loopingz.com",
  integrations: [
    starlight({
      title: "smtp-relay",
      logo: { src: "./src/assets/smtp-relay-mark.svg" },
      favicon: "/favicon.svg",
      plugins: [starlightLinksValidator()],
      sidebar: [
        { label: "Getting started", slug: "getting-started" },
        {
          label: "Concepts",
          items: ["concepts/flows", "concepts/routing", "concepts/options", "concepts/variables", "concepts/loggers"]
        },
        {
          label: "Filters",
          items: ["filters/whitelist", "filters/static-auth", "filters/http-auth", "filters/http-filter", "filters/mail-auth"]
        },
        {
          label: "Outputs",
          items: ["outputs/file", "outputs/log", "outputs/nodemailer", "outputs/aws", "outputs/gcp"]
        },
        {
          label: "Guides",
          items: ["guides/dkim", "guides/replace-aws-smtp-relay"]
        }
      ],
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
      components: {
        ThemeSelect: "./src/components/ThemeSelect.astro",
        Head: "./src/components/Head.astro",
        SkipLink: "./src/components/SkipLink.astro"
      },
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

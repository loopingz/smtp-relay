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
      // Dark only: ThemeProvider forces data-theme="dark"; a single code theme means no light code CSS is emitted.
      expressiveCode: { themes: ["starlight-dark"] },
      components: {
        ThemeProvider: "./src/components/ThemeProvider.astro",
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

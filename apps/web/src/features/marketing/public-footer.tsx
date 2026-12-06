import type { Locale } from "@kipivo/i18n/runtime";
import { getPublicTranslator } from "@kipivo/i18n";
import { docsUrlFor, pathFor } from "./public-seo";

export function PublicFooter({ locale, docsHref }: { locale: Locale; docsHref?: string }) {
  const docs = docsHref ?? docsUrlFor(locale);
  return (
    <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t border-border py-7 text-sm sm:py-9">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <a
          href={pathFor(locale)}
          className="inline-flex items-center gap-2 font-semibold text-foreground"
        >
          <img src="/favicon.svg" alt="" className="size-6" />
          Kipivo
        </a>
        <span className="text-xs text-muted-foreground">Apache-2.0</span>
      </div>
      <nav
        aria-label={getPublicTranslator(locale)("publicNav")}
        className="flex flex-wrap gap-x-5 gap-y-2"
      >
        <a
          className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          href={docs}
        >
          {getPublicTranslator(locale)("publicDocsTitle")}
        </a>
        <a
          className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          href="https://github.com/kipivo/kipivo"
        >
          GitHub
        </a>
        <a
          className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          href={pathFor(locale, "privacy")}
        >
          {getPublicTranslator(locale)("publicPrivacyTitle")}
        </a>
        <a
          className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          href={pathFor(locale, "terms")}
        >
          {getPublicTranslator(locale)("publicTermsTitle")}
        </a>
      </nav>
    </footer>
  );
}

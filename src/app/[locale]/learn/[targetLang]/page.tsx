import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import {
  isLearnable,
  LEARNABLE_LANGUAGES,
  languageName,
} from "@/lib/languages";

// URL: /{ui_locale}/learn/{target_lang}/… (docs mục 3.9)
export function generateStaticParams() {
  return LEARNABLE_LANGUAGES.map((targetLang) => ({ targetLang }));
}

export default async function LearnPage({
  params,
}: PageProps<"/[locale]/learn/[targetLang]">) {
  const { targetLang } = await params;
  if (!isLearnable(targetLang)) notFound();

  const t = await getTranslations("Learn");
  const locale = await getLocale();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">
        {t("title", { language: languageName(targetLang, locale) })}
      </h1>
      <p className="text-muted-foreground">{t("description")}</p>
      <div>
        <Button asChild variant="outline">
          <Link href="/">{t("backHome")}</Link>
        </Button>
      </div>
    </div>
  );
}

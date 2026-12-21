import { ArrowRightIcon, BookOpenIcon, HexagonIcon } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { languageName } from "@/lib/languages";

export default async function HomePage() {
  const t = await getTranslations("Home");
  const locale = await getLocale();
  const english = languageName("en", locale);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-12">
      <section className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          {t("tagline")}
        </h1>
        <p className="max-w-prose text-lg text-muted-foreground">
          {t("intro")}
        </p>
        <div>
          <Button asChild size="lg">
            <Link href="/learn/en">
              {t("startLearning", { language: english })}
              <ArrowRightIcon aria-hidden className="rtl:rotate-180" />
            </Link>
          </Button>
        </div>
      </section>

      <Tabs defaultValue="path" className="gap-4">
        <TabsList aria-label={t("tabsLabel")}>
          <TabsTrigger value="path">
            <HexagonIcon aria-hidden />
            {t("tabPath")}
          </TabsTrigger>
          <TabsTrigger value="library">
            <BookOpenIcon aria-hidden />
            {t("tabLibrary")}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="path" className="rounded-xl border bg-card p-6">
          <p>{t("pathDescription")}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("comingSoon")}
          </p>
        </TabsContent>
        <TabsContent value="library" className="rounded-xl border bg-card p-6">
          <p>{t("libraryDescription")}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("comingSoon")}
          </p>
        </TabsContent>
      </Tabs>
    </div>
  );
}

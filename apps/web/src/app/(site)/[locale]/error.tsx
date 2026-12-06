"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Container } from "@/components/site/container";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("common.errors.error");
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <Container className="py-24 md:py-36">
      <h1 className="max-w-2xl text-balance text-4xl md:text-6xl">{t("title")}</h1>
      <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">{t("text")}</p>
      {error.digest ? <p className="mt-3 text-xs text-muted">Ref: {error.digest}</p> : null}
      <div className="mt-10 flex flex-wrap gap-4">
        <button type="button" onClick={reset} className={cn(buttonVariants({ size: "lg" }))}>
          {t("retry")}
        </button>
        <Link href="/" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
          {t("home")}
        </Link>
      </div>
    </Container>
  );
}

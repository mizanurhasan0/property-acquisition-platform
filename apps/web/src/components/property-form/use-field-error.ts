"use client";

import { useTranslations } from "next-intl";
import type { FieldError } from "react-hook-form";

/**
 * Translates schema/API error keys such as "validation.required".
 * Looks in the shared root `validation.*` namespace first, then in `form.errors.*`.
 */
export function useTranslateError() {
  const t = useTranslations();
  const tf = useTranslations("form");
  return (message?: string): string | undefined => {
    if (!message) return undefined;
    if (message.startsWith("validation.")) {
      if (t.has(message as never)) return t(message as never);
      const short = message.slice("validation.".length);
      if (tf.has(`errors.${short}` as never)) return tf(`errors.${short}` as never);
      return tf("errors.generic");
    }
    return tf("errors.generic");
  };
}

export function useFieldError() {
  const translate = useTranslateError();
  return (error?: FieldError | { message?: string }) => translate(error?.message);
}

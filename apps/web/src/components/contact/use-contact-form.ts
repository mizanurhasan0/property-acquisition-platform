"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { contactMessageSchema, type ContactMessageInput } from "@huurbaken/shared";
import { ApiError } from "@/lib/api/client";
import { sendContactMessage } from "@/lib/api/public";

export type Values = {
  name: string;
  email: string;
  subject: string;
  message: string;
  privacyAccepted: boolean;
  website: string;
};
const EMPTY: Values = {
  name: "",
  email: "",
  subject: "",
  message: "",
  privacyAccepted: false,
  website: "",
};
type ErrorKind = "network" | "server" | "rateLimit" | "validation";
export const MESSAGE_MAX = 4000;

export function useContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "success">("idle");
  const [error, setError] = useState<ErrorKind | null>(null);
  const sending = useRef(false);
  const successRef = useRef<HTMLHeadingElement>(null);
  const form = useForm<Values>({
    defaultValues: EMPTY,
    resolver: zodResolver(contactMessageSchema) as never,
    mode: "onTouched",
  });
  // A server-reported field error goes away as soon as the visitor edits that field.
  useEffect(
    () =>
      form.subscribe({
        formState: { values: true },
        callback: ({ name, type }) => {
          const field = name as keyof Values | undefined;
          if (field && type && form.formState.errors[field]?.type === "server")
            form.clearErrors(field);
        },
      }),
    [form],
  );

  const onSubmit = form.handleSubmit(async (values) => {
    if (sending.current) return;
    sending.current = true;
    setState("sending");
    setError(null);
    try {
      await sendContactMessage(values as ContactMessageInput);
      form.reset(EMPTY);
      setState("success");
      requestAnimationFrame(() => successRef.current?.focus());
    } catch (e) {
      setState("idle");
      if (e instanceof ApiError) {
        if (e.status === 0) setError("network");
        else if (e.status === 429) setError("rateLimit");
        else if (e.status === 400 || e.status === 422) {
          let mapped = false;
          for (const [path, msgs] of Object.entries(e.details ?? {})) {
            if (path in EMPTY) {
              form.setError(path as keyof Values, { type: "server", message: msgs[0] });
              mapped = true;
            }
          }
          if (mapped) {
            const first = (Object.keys(EMPTY) as (keyof Values)[]).find(
              (k) => k in (e.details ?? {}),
            );
            if (first) setTimeout(() => form.setFocus(first), 50);
          }
          setError("validation");
        } else setError("server");
      } else setError("server");
    } finally {
      sending.current = false;
    }
  });

  return { form, state, error, onSubmit, successRef, sendAnother: () => setState("idle") };
}

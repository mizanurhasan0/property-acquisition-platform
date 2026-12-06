"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginInput } from "@huurbaken/shared";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { login } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";
import { Spinner } from "./ui/spinner";

const FIELD_MESSAGES: Record<string, string> = {
  "validation.required": "This field is required.",
  "validation.email": "Enter a valid email address.",
};
const msg = (m?: string) => (m ? (FIELD_MESSAGES[m] ?? "Invalid value.") : undefined);

const DEMO_EMAIL = process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL;
const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD;

export function LoginForm() {
  const router = useRouter();
  const [formError, setFormError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const inflight = React.useRef(false);
  const signIn = React.useCallback(
    async (values: LoginInput) => {
      if (inflight.current) return;
      inflight.current = true;
      setFormError(null);
      try {
        await login(values);
        router.replace("/admin");
        router.refresh();
      } catch (e) {
        if (e instanceof ApiError && e.status === 429)
          setFormError("Too many sign-in attempts. Please wait a few minutes and try again.");
        else if (e instanceof ApiError && (e.status === 401 || e.status === 400))
          setFormError("The email or password is incorrect.");
        else if (e instanceof ApiError && e.code === "NETWORK_ERROR")
          setFormError("Could not reach the server. Please try again.");
        else setFormError("Sign-in failed. Please try again.");
        inflight.current = false;
      }
    },
    [router],
  );

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => handleSubmit(signIn)(e);
  const [demoBusy, setDemoBusy] = React.useState(false);
  const demoLogin = async () => {
    if (!DEMO_EMAIL || !DEMO_PASSWORD) return;
    setDemoBusy(true);
    await signIn({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
    setDemoBusy(false);
  };

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-5">
      <div aria-live="assertive">
        {formError && (
          <p
            role="alert"
            className="rounded-md border border-danger/30 bg-[#f4ddd6] px-3.5 py-3 text-sm text-[#7a2a1f]"
          >
            {formError}
          </p>
        )}
      </div>
      <Field id="email" label="Email" error={msg(errors.email?.message)}>
        <Input
          id="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
      </Field>
      <Field id="password" label="Password" error={msg(errors.password?.message)}>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? "password-error" : undefined}
          {...register("password")}
        />
      </Field>
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <Spinner /> Signing in…
          </>
        ) : (
          "Sign in"
        )}
      </Button>
      {DEMO_EMAIL && DEMO_PASSWORD && (
        <div className="mt-2 space-y-3 border-t border-line pt-5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Demo access</p>
          <dl className="space-y-1 text-sm">
            <div className="flex gap-2">
              <dt className="w-20 text-muted">Email</dt>
              <dd className="break-all font-mono">{DEMO_EMAIL}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-20 text-muted">Password</dt>
              <dd className="break-all font-mono">{DEMO_PASSWORD}</dd>
            </div>
          </dl>
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            disabled={demoBusy || isSubmitting}
            onClick={demoLogin}
          >
            {demoBusy ? (
              <>
                <Spinner /> Signing in…
              </>
            ) : (
              "Auto login as demo admin"
            )}
          </Button>
        </div>
      )}
    </form>
  );
}

"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";
import { changePasswordSchema } from "@huurbaken/shared";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { changePassword, handleUnauthorized, me } from "@/lib/api/admin";
import { cn } from "@/lib/utils";
import { Panel } from "../panel";
import { Spinner } from "../ui/spinner";
import { useToast } from "../ui/toast";
import { passwordStrength } from "./password-strength";

const formSchema = changePasswordSchema
  .extend({ confirmPassword: z.string().min(1, "validation.required") })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "mismatch",
  })
  .refine((v) => v.newPassword !== v.currentPassword, { path: ["newPassword"], message: "same" });
type FormValues = z.infer<typeof formSchema>;

const MESSAGES: Record<string, string> = {
  "validation.required": "This field is required.",
  "validation.passwordTooShort": "Use at least 12 characters.",
  mismatch: "The passwords do not match.",
  same: "The new password must differ from the current one.",
};
const msg = (m?: string) => (m ? (MESSAGES[m] ?? "Invalid value.") : undefined);

function PasswordInput({
  id,
  show,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { id: string; show: boolean }) {
  return <Input id={id} type={show ? "text" : "password"} {...props} />;
}

export function ChangePassword() {
  const router = useRouter();
  const toast = useToast();
  const [show, setShow] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);
  const inflight = React.useRef(false);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });
  const pw = useWatch({ control, name: "newPassword" });
  const st = passwordStrength(pw ?? "");

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) =>
    handleSubmit(
      async ({ currentPassword, newPassword }) => {
        if (inflight.current) return;
        inflight.current = true;
        setFormError(null);
        setDone(false);
        try {
          await changePassword({ currentPassword, newPassword });
          reset();
          setDone(true);
          toast.success("Your password was changed.");
          // The API may end this session when the password changes; if so, send the user to sign in again.
          try {
            await me();
          } catch (e) {
            if (e instanceof ApiError && e.status === 401) handleUnauthorized("password");
          }
          router.refresh();
        } catch (e) {
          if (e instanceof ApiError && e.details?.newPassword)
            setError("newPassword", { message: "same" });
          if (
            e instanceof ApiError &&
            (e.code === "INVALID_CREDENTIALS" || (e.status === 400 && /current/i.test(e.message)))
          )
            setFormError("The current password is incorrect.");
          else if (e instanceof ApiError && e.status === 429)
            setFormError("Too many attempts. Please wait a few minutes and try again.");
          else if (e instanceof ApiError && e.status === 400)
            setFormError("The new password was rejected. Use at least 12 characters.");
          else if (e instanceof ApiError && e.code === "NETWORK_ERROR")
            setFormError("Could not reach the server. Please try again.");
          else if (e instanceof ApiError && e.status === 404)
            setFormError("Changing the password is not available on this server yet.");
          else setFormError("Could not change the password. Please try again.");
        } finally {
          inflight.current = false;
        }
      },
      () => {
        setFormError(null);
        setDone(false);
      },
    )(e);

  return (
    <Panel
      id="password"
      title="Change password"
      description="Use at least 12 characters. A passphrase of several words works well."
    >
      <form method="post" onSubmit={onSubmit} noValidate className="max-w-md space-y-4">
        <div aria-live="assertive">
          {formError && (
            <p
              role="alert"
              className="rounded-xl border border-danger/30 bg-[#f4ddd6] px-3.5 py-3 text-sm text-[#7a2a1f]"
            >
              {formError}
            </p>
          )}
          {done && !formError && (
            <p
              role="status"
              className="rounded-xl border border-success/30 bg-[#e3ecdc] px-3.5 py-3 text-sm text-[#33502f]"
            >
              Password changed. Use the new password the next time you sign in.
            </p>
          )}
        </div>
        <Field
          id="currentPassword"
          label="Current password"
          error={msg(errors.currentPassword?.message)}
        >
          <PasswordInput
            id="currentPassword"
            show={show}
            autoComplete="current-password"
            aria-invalid={!!errors.currentPassword}
            aria-describedby={errors.currentPassword ? "currentPassword-error" : undefined}
            {...register("currentPassword")}
          />
        </Field>
        <Field id="newPassword" label="New password" error={msg(errors.newPassword?.message)}>
          <PasswordInput
            id="newPassword"
            show={show}
            autoComplete="new-password"
            aria-invalid={!!errors.newPassword}
            aria-describedby={`newPassword-hint${errors.newPassword ? " newPassword-error" : ""}`}
            {...register("newPassword")}
          />
        </Field>
        <div id="newPassword-hint" aria-live="polite" className="-mt-2">
          <div className="flex gap-1" aria-hidden>
            {[1, 2, 3].map((i) => (
              <span
                key={i}
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-colors",
                  st.score >= i ? (st.score === 3 ? "bg-success" : "bg-brand") : "bg-sand",
                )}
              />
            ))}
          </div>
          <p className="mt-1 h-4 text-xs text-muted">{st.label && <>Strength: {st.label}</>}</p>
        </div>
        <Field
          id="confirmPassword"
          label="Repeat new password"
          error={msg(errors.confirmPassword?.message)}
        >
          <PasswordInput
            id="confirmPassword"
            show={show}
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            aria-describedby={errors.confirmPassword ? "confirmPassword-error" : undefined}
            {...register("confirmPassword")}
          />
        </Field>
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-pressed={show}
          className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink"
        >
          {show ? (
            <EyeOff aria-hidden className="size-4" />
          ) : (
            <Eye aria-hidden className="size-4" />
          )}{" "}
          {show ? "Hide" : "Show"} passwords
        </button>
        <div>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Spinner /> Saving…
              </>
            ) : (
              "Change password"
            )}
          </Button>
        </div>
      </form>
    </Panel>
  );
}

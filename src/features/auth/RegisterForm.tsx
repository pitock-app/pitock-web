"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { getAuthProvider } from "@/lib/auth";
import { it } from "@/lib/i18n/it";
import { LEGAL_VERSION } from "@/lib/legal";
import { registerSchema, type RegisterValues } from "./auth.schema";
import { authErrorMessage } from "./auth-error-message";
import { AuthCard } from "./AuthCard";
import { FormField } from "./FormField";

const t = it.auth;

export function RegisterForm({ mockMode = false }: { mockMode?: boolean }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  // Resta true fino al cambio di pagina, così il pulsante non si riattiva.
  const [redirecting, setRedirecting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const confirmationRef = useRef<HTMLParagraphElement>(null);

  // Il form sparisce: il focus va al messaggio, che così viene anche letto.
  useEffect(() => {
    if (confirmationSent) confirmationRef.current?.focus();
  }, [confirmationSent]);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: "", password: "", passwordConfirm: "" } as Partial<RegisterValues>,
  });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setFormError(null);
    const now = new Date().toISOString();
    try {
      const { needsEmailConfirmation } = await getAuthProvider().signUp(email, password, {
        // Prova di ogni consenso (art. 7.1 GDPR): versione dei testi e momento.
        consent_version: LEGAL_VERSION,
        terms_accepted_at: now,
        age_confirmed: true,
        health_consent_at: now,
      });
      if (needsEmailConfirmation) {
        setConfirmationSent(true);
        return;
      }
      setRedirecting(true);
      router.replace("/onboarding");
      router.refresh();
    } catch (error) {
      setFormError(authErrorMessage(error));
    }
  });

  return (
    <AuthCard
      title={t.registerTitle}
      description={t.registerDescription}
      footer={
        <>
          {t.haveAccount}{" "}
          <Link href="/login" className="text-foreground font-medium underline underline-offset-4">
            {t.goToLogin}
          </Link>
        </>
      }
    >
      {mockMode && (
        <p className="bg-muted text-muted-foreground rounded-md px-3 py-2 text-sm">
          {t.mockNotice}
        </p>
      )}
      {confirmationSent ? (
        <p
          ref={confirmationRef}
          role="status"
          tabIndex={-1}
          className="focus-visible:ring-ring rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2"
        >
          {t.checkEmail}
        </p>
      ) : (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormField
            id="email"
            label={t.email}
            type="email"
            autoComplete="email"
            inputMode="email"
            error={errors.email?.message}
            {...register("email")}
          />
          <FormField
            id="password"
            label={t.password}
            type="password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register("password")}
          />
          <FormField
            id="passwordConfirm"
            label={t.passwordConfirm}
            type="password"
            autoComplete="new-password"
            error={errors.passwordConfirm?.message}
            {...register("passwordConfirm")}
          />
          {(
            [
              ["terms", "/legal#termini"],
              ["health", "/legal#privacy"],
            ] as const
          ).map(([name, href]) => (
            <div key={name} className="flex flex-col gap-1 text-sm">
              <label className="flex gap-2">
                <input type="checkbox" className="mt-1" {...register(name)} />
                <span>
                  {t[name].before}
                  <Link href={href} target="_blank" className="underline underline-offset-4">
                    {t[name].link}
                  </Link>
                  {t[name].after}
                </span>
              </label>
              {errors[name] && <p className="text-destructive">{errors[name].message}</p>}
            </div>
          ))}
          {formError && (
            <p role="alert" className="text-destructive text-sm">
              {formError}
            </p>
          )}
          <Button type="submit" size="lg" className="h-11" disabled={isSubmitting || redirecting}>
            {isSubmitting || redirecting ? t.registering : t.register}
          </Button>
          <p className="text-muted-foreground text-xs">
            {t.registerNotice}{" "}
            <Link href="/legal#privacy" target="_blank" className="underline underline-offset-4">
              {t.privacyLink}
            </Link>
          </p>
        </form>
      )}
    </AuthCard>
  );
}

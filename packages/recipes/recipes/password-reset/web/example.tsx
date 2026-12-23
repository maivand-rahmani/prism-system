"use client";

import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import { PasswordReset, passwordResetLabels, type PasswordResetLabels } from "./password-reset";

const labels: Record<RecipeLocale, PasswordResetLabels> = {
  en: passwordResetLabels,
  fa: {
    title: "بازیابی رمز عبور",
    description: "ایمیل حساب خود را بنویسید. پیوندی می‌فرستیم که یک ساعت کار می‌کند.",
    email: "ایمیل",
    emailError: "نشانی را مانند name@company.com بنویسید.",
    submit: "فرستادن پیوند",
    failedTitle: "پیوند فرستاده نشد",
    failedDescription: "مشکلی از طرف ما پیش آمد. یک دقیقه بعد دوباره بکوشید.",
    sentTitle: "ایمیل خود را ببینید",
    sentDescription: (email) =>
      `اگر \u2068${email}\u2069 حساب داشته باشد، پیوند در راه است. پوشهٔ هرزنامه را هم ببینید.`,
    tryAnother: "نشانی دیگر",
    back: "بازگشت به ورود",
  },
};

const statuses = { error: "failed", success: "sent" } as const;

export function Example({ state, locale }: RecipeExampleProps) {
  const initialStatus = state === "error" || state === "success" ? statuses[state] : "editing";
  return (
    <PasswordReset
      signInHref="#sign-in"
      labels={labels[locale]}
      initialEmail={initialStatus === "editing" ? undefined : "maya@example.com"}
      initialStatus={initialStatus}
      onRequest={() => new Promise((resolve) => setTimeout(resolve, 400))}
    />
  );
}

"use client";

import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import { SignIn, signInLabels, type SignInLabels } from "./sign-in";

const labels: Record<RecipeLocale, SignInLabels> = {
  en: signInLabels,
  fa: {
    continueWith: (provider) => `ادامه با ${provider}`,
    withEmail: "یا با ایمیل وارد شوید",
    email: "ایمیل",
    password: "رمز عبور",
    showPassword: "نمایش رمز عبور",
    forgot: "رمز عبور را فراموش کرده‌اید؟",
    submit: "ورود",
    noAccount: "هنوز حساب ندارید؟",
    signUp: "ساختن حساب",
    failedTitle: "وارد نشدید",
  },
};

const content = {
  en: {
    title: "Welcome back",
    promise: "Your week is where you left it: three results, five habits, and one evening review.",
    error: "The email and the password do not match. Check both and try again.",
  },
  fa: {
    title: "خوش آمدید",
    promise: "هفتهٔ شما همان‌جاست که گذاشته بودید: سه نتیجه، پنج عادت و یک مرور شبانه.",
    error: "ایمیل و رمز عبور با هم نمی‌خوانند. هر دو را بررسی کنید و دوباره بکوشید.",
  },
};

const providers = [
  { id: "google", name: "Google" },
  { id: "github", name: "GitHub" },
];

export function Example({ state, locale }: RecipeExampleProps) {
  const { title, promise, error } = content[locale];
  const refuse = () =>
    new Promise<void>((_resolve, reject) => setTimeout(() => reject(new Error(error)), 400));
  return (
    <SignIn
      title={title}
      promise={promise}
      providers={providers}
      links={{ forgot: "#forgot", signUp: "#sign-up" }}
      labels={labels[locale]}
      initialEmail={state === "default" ? undefined : "maya@example.com"}
      initialPending={state === "loading" ? "google" : null}
      initialError={state === "error" ? error : null}
      onProvider={refuse}
      onPassword={refuse}
    />
  );
}

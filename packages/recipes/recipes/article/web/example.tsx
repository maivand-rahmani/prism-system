import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import { Article, type ArticleContent } from "./article";

const articles: Record<RecipeLocale, ArticleContent> = {
  en: {
    category: "Planning",
    title: "Plan the week in twenty minutes",
    lead: "A short review on Sunday saves an hour of deciding on every other day.",
    published: { dateTime: "2026-11-08", text: "November 8, 2026" },
    sections: [
      {
        id: "look-back",
        heading: "Look back first",
        paragraphs: [
          "Open last week and read what you finished. Two or three lines are enough: what worked, what moved, and why.",
          "Do not plan yet. A plan made before the review repeats the same mistakes.",
        ],
      },
      {
        id: "choose-three",
        heading: "Choose three results",
        paragraphs: [
          "Write down three results that would make the week good. Everything else is allowed to wait.",
        ],
      },
    ],
    next: {
      title: "Try it this Sunday",
      description: "The weekly review template has the three questions ready.",
      action: { label: "Open the template", href: "#template" },
      more: { label: "All articles", href: "#articles" },
    },
  },
  fa: {
    category: "برنامه‌ریزی",
    title: "هفته را در بیست دقیقه برنامه‌ریزی کنید",
    lead: "یک مرور کوتاه در پایان هفته، در روزهای دیگر یک ساعت وقت شما را نگه می‌دارد.",
    published: { dateTime: "2026-11-08", text: "۸ نوامبر ۲۰۲۶" },
    sections: [
      {
        id: "look-back",
        heading: "نخست به گذشته نگاه کنید",
        paragraphs: [
          "هفتهٔ گذشته را باز کنید و کارهای انجام‌شده را بخوانید. دو یا سه سطر کافی است: چه خوب پیش رفت، چه جابه‌جا شد و چرا.",
          "هنوز برنامه نریزید. برنامه‌ای که پیش از مرور نوشته شود، همان اشتباه‌ها را تکرار می‌کند.",
        ],
      },
      {
        id: "choose-three",
        heading: "سه نتیجه را انتخاب کنید",
        paragraphs: [
          "سه نتیجه‌ای را بنویسید که هفته را خوب می‌سازد. بقیهٔ کارها می‌تواند صبر کند.",
        ],
      },
    ],
    next: {
      title: "همین هفته امتحان کنید",
      description: "در قالب مرور هفتگی، هر سه پرسش آماده است.",
      action: { label: "باز کردن قالب", href: "#template" },
      more: { label: "همهٔ مقاله‌ها", href: "#articles" },
    },
  },
};

export function Example({ locale }: RecipeExampleProps) {
  return <Article article={articles[locale]} />;
}

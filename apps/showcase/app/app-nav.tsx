import Link from "next/link";

/**
 * The places of this site. Every header renders this list, so a new section,
 * such as Recipes, is one entry here plus its own route.
 */
const PLACES = [
  { id: "components", label: "Components", href: "/" },
  { id: "studio", label: "Studio", href: "/studio" },
] as const;

export type Place = (typeof PLACES)[number]["id"];

export function AppNav({ current }: { current: Place }) {
  return (
    <div className="app-nav">
      <span className="brand-mark" aria-hidden="true">
        P
      </span>
      <nav aria-label="Prism">
        <ul>
          {PLACES.map(({ id, label, href }) => (
            <li key={id}>
              <Link href={href} aria-current={id === current ? "page" : undefined}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

import Link from "next/link";

/**
 * The places of this site. Every header renders this list, so a new section is
 * one entry here plus its own route. Each address keeps the chosen system.
 */
const PLACES = [
  { id: "components", label: "Components", href: (system: string) => `/showcase/${system}` },
  { id: "recipes", label: "Recipes", href: (system: string) => `/recipes?system=${system}` },
  { id: "studio", label: "Studio", href: (system: string) => `/studio?system=${system}` },
] as const;

export type Place = (typeof PLACES)[number]["id"];

export function AppNav({ current, systemId }: { current: Place; systemId: string }) {
  return (
    <div className="app-nav">
      <span className="brand-mark" aria-hidden="true">
        P
      </span>
      <nav aria-label="Prism">
        <ul>
          {PLACES.map(({ id, label, href }) => (
            <li key={id}>
              <Link href={href(systemId)} aria-current={id === current ? "page" : undefined}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

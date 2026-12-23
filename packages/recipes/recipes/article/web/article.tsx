import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Cluster,
  Container,
  Heading,
  Link,
  Separator,
  Stack,
  Text,
} from "prism:system";
import styles from "./article.module.css";

export interface ArticleContent {
  category: string;
  title: string;
  lead: string;
  published: { dateTime: string; text: string };
  sections: { id: string; heading: string; paragraphs: string[] }[];
  /** The one next step offered after the text. */
  next: {
    title: string;
    description: string;
    action: { label: string; href: string };
    more: { label: string; href: string };
  };
}

/**
 * Works as a Server Component: it uses the flat `CardHeader` exports, because
 * `Card.Header` cannot be read through a client reference.
 */
export function Article({ article }: { article: ArticleContent }) {
  const { next } = article;
  return (
    <Container as="main" className={styles.page}>
      <Stack>
        <Cluster>
          <Badge variant="info">{article.category}</Badge>
          <Text as="span">
            <time dateTime={article.published.dateTime}>{article.published.text}</time>
          </Text>
        </Cluster>
        <Heading level={1}>{article.title}</Heading>
        <Text>{article.lead}</Text>
        <Separator decorative />

        {article.sections.map((section) => (
          <section key={section.id} aria-labelledby={section.id}>
            <Stack>
              <Heading level={2} id={section.id}>
                {section.heading}
              </Heading>
              {section.paragraphs.map((paragraph) => (
                <Text key={paragraph}>{paragraph}</Text>
              ))}
            </Stack>
          </section>
        ))}

        <Card asChild variant="muted">
          <aside>
            <CardHeader>
              <CardTitle>{next.title}</CardTitle>
              <CardDescription>{next.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Cluster>
                <Button asChild>
                  <a href={next.action.href}>{next.action.label}</a>
                </Button>
                <Link href={next.more.href}>{next.more.label}</Link>
              </Cluster>
            </CardContent>
          </aside>
        </Card>
      </Stack>
    </Container>
  );
}

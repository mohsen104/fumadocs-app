import { getPageImage, getPageMarkdownUrl, source } from '@/lib/source';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from 'fumadocs-ui/layouts/docs/page';
import { notFound } from 'next/navigation';
import { getMDXComponents } from '@/components/mdx';
import type { Metadata } from 'next';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { BookCatalog, BookCover } from '@/components/book-catalog';
import books from '@/lib/books.json';
import { gitConfig } from '@/lib/shared';

export default async function Page(props: PageProps<'/docs/[[...slug]]'>) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;
  const isCatalog = page.slugs.length === 0;
  const book = page.slugs.length === 1
    ? books.find(({ slug }) => slug === page.slugs[0])
    : undefined;
  const markdownUrl = getPageMarkdownUrl(page).url;

  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      <DocsTitle>{book?.title ?? page.data.title}</DocsTitle>
      <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
      {isCatalog ? <BookCatalog /> : (
        <>
          {book && (
            <div className="my-4 flex flex-wrap items-center gap-5">
              <div className="w-28 shrink-0"><BookCover book={book} eager /></div>
              <div>
                <p className="font-medium">{book.author}</p>
                <p className="text-sm text-fd-muted-foreground">{book.edition}</p>
                <div className="mt-1 flex flex-wrap gap-x-3 text-sm">
                  <a className="underline" href={book.source}>Book details</a>
                  <a className="underline" href={book.coverSource}>Cover source</a>
                </div>
              </div>
            </div>
          )}
          <div className="flex flex-row gap-2 items-center border-b pb-6">
            <MarkdownCopyButton markdownUrl={markdownUrl} />
            <ViewOptionsPopover
              markdownUrl={markdownUrl}
              githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/content/docs/${page.path}`}
            />
          </div>
          <DocsBody>
            <MDX
              components={getMDXComponents({
                // this allows you to link to other pages with relative file paths
                a: createRelativeLink(source, page),
              })}
            />
          </DocsBody>
        </>
      )}
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: PageProps<'/docs/[[...slug]]'>): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const book = page.slugs.length === 1
    ? books.find(({ slug }) => slug === page.slugs[0])
    : undefined;

  return {
    title: book?.title ?? page.data.title,
    description: page.data.description,
    openGraph: {
      images: book ? `/covers/${book.slug}.webp` : getPageImage(page).url,
    },
  };
}

import Image from 'next/image';
import Link from 'next/link';
import books from '@/lib/books.json';

export function BookCover({ book, eager = false }: {
  book: (typeof books)[number];
  eager?: boolean;
}) {
  return (
    <Image
      src={book.slug === "build-a-large-language-model" ? "/covers/build-a-large-language-model.svg" : `/covers/${book.slug}.webp`}
      alt={eager ? `Cover of ${book.title}` : ''}
      width={120}
      height={180}
      loading={eager ? 'eager' : 'lazy'}
      className="h-40 w-full object-contain sm:h-44"
    />
  );
}

export function BookCatalog() {
  return (
    <ul className="grid list-none gap-4 p-0 sm:grid-cols-2 xl:grid-cols-3">
      {books.map((book) => (
        <li key={book.slug}>
          <Link
            href={`/docs/${book.slug}`}
            className="flex h-full flex-col overflow-hidden rounded-xl border bg-fd-card no-underline transition-colors hover:border-fd-primary focus-visible:outline-2 focus-visible:outline-fd-primary"
          >
            <div className="bg-fd-muted p-4">
              <BookCover book={book} />
            </div>
            <div className="flex flex-col gap-1 px-4 py-3">
              <span className="font-semibold text-fd-card-foreground">{book.title}</span>
              <span className="text-sm text-fd-muted-foreground">{book.author}</span>
              <span className="mt-1 text-sm text-fd-muted-foreground">{book.description}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

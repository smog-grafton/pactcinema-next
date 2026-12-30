import Link from "next/link";

type Props = { page: number; pages: number; address: (page: number) => string };

export default function Pager({ page, pages, address }: Props) {
  if (pages < 2) return null;
  return (
    <nav className="d-flex align-items-center gap-3 mt-5" aria-label="Pages">
      {page > 1 && (
        <Link className="btn btn-outline-light" href={address(page - 1)}>
          Previous
        </Link>
      )}
      <span className="text-quiet">{`Page ${page} of ${pages}`}</span>
      {page < pages && (
        <Link className="btn btn-outline-light" href={address(page + 1)}>
          Next
        </Link>
      )}
    </nav>
  );
}

import type { Metadata } from "next";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import { data } from "@/lib/api";
import { day } from "@/lib/format";

type Text = { name: string; slug: string; html: string; updated_at: string | null };
type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => data<Text>(`pages/${encodeURIComponent((await params).slug)}`);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const page = await find(props);
  return { title: page.name, alternates: { canonical: `/pages/${page.slug}` } };
}

export default async function TextPage(props: Props) {
  const page = await find(props);
  return (
    <>
      <BreadcrumbWidget title={page.name} />
      <div className="container-fluid">
        {/* Written by staff in the admin. The backend strips anything that could run (App\Support\SafeHtml). */}
        <div className="pact-prose" dangerouslySetInnerHTML={{ __html: page.html }} />
        {page.updated_at && page.slug !== "about" && <p className="text-quiet mt-5">Last changed {day(page.updated_at)}</p>}
      </div>
    </>
  );
}

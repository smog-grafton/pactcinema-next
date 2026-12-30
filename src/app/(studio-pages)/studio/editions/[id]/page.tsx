import type { Metadata } from "next";
import EditionEditor from "@/components/studio/EditionEditor";
import { data } from "@/lib/api";
import { find, may } from "@/lib/studio";
import type { FilmRow, Options, StudioEdition } from "@/lib/studio-types";

type Props = { params: Promise<{ id: string }> };

const load = async ({ params }: Props) => {
  const id = Number((await params).id) || 0;
  return find<StudioEdition>(`editions/${id}`, `/studio/editions/${id}`);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { item } = await load(props);
  return { title: `${item.name}, ${item.festival.name}` };
}

export default async function StudioEditionPage(props: Props) {
  const { publisher, item } = await load(props);
  const [films, options] = await Promise.all([data<FilmRow[]>(`studio/${publisher.id}/films`), data<Options>("studio/options")]);

  return <EditionEditor key={item.id} initial={item} publisher={publisher} edits={may.content(publisher)} films={films} currencies={options.currencies} />;
}

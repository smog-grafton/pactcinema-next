import type { Metadata } from "next";
import FilmEditor from "@/components/studio/FilmEditor";
import { config, data, read } from "@/lib/api";
import { find, may } from "@/lib/studio";
import type { Options, Places, StudioFilm } from "@/lib/studio-types";

type Props = { params: Promise<{ id: string }> };

const load = async ({ params }: Props) => {
  const id = Number((await params).id) || 0;
  return find<StudioFilm>(`films/${id}`, `/studio/films/${id}`);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await load(props)).item.title };
}

export default async function StudioFilmPage(props: Props) {
  const { publisher, item } = await load(props);
  const [options, places, site] = await Promise.all([data<Options>("studio/options"), read<Places>("countries"), config()]);

  return <FilmEditor key={item.id} initial={item} publisher={publisher} edits={may.content(publisher)} options={options} countries={places.data} languages={places.languages} terms={site.terms} />;
}

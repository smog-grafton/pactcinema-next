import type { Metadata } from "next";
import WatchScreen from "@/components/player/WatchScreen";
import { read } from "@/lib/api";
import type { FilmDetail } from "@/lib/types";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ episode?: string }> };

const find = async ({ params }: Props) => (await read<{ data: FilmDetail }>(`films/${encodeURIComponent((await params).slug)}`)).data;

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: `Watch ${(await find(props)).title}`, robots: { index: false } };
}

export default async function WatchPage(props: Props) {
  const film = await find(props);
  const wanted = Number((await props.searchParams).episode) || null;
  const episodes = film.seasons.flatMap((season) => season.episodes.filter((episode) => episode.ready));
  const episode = episodes.find((item) => item.id === wanted) ?? episodes[0] ?? null;

  return <WatchScreen key={film.id} film={film} first={episode} />;
}

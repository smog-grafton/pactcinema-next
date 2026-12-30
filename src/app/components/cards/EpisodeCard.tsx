import Image from "@/components/Picture";
import Link from "next/link";
import type { FilmDetail } from "@/lib/types";

type Props = { episode: FilmDetail["seasons"][number]["episodes"][number]; slug: string; canWatch: boolean };

const EpisodeCard = ({ episode, slug, canWatch }: Props) => (
  <li className="episode-block">
    <div className="block-image">{episode.still && <Image src={episode.still} alt="" fill sizes="12rem" />}</div>
    <div>
      <h3 className="episode-title">
        {canWatch && episode.ready ? <Link href={`/watch/${slug}?episode=${episode.id}`}>{`${episode.number}. ${episode.title}`}</Link> : `${episode.number}. ${episode.title}`}
      </h3>
      {episode.summary && <p>{episode.summary}</p>}
      {!episode.ready && <p className="text-quiet">Not online yet.</p>}
    </div>
  </li>
);

export default EpisodeCard;

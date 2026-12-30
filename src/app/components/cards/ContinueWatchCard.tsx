import Image from "@/components/Picture";
import Link from "next/link";
import type { Stop } from "@/lib/progress";

const ContinueWatchCard = ({ stop, onForget }: { stop: Stop; onForget: () => void }) => {
  const left = Math.max(1, Math.round((stop.length - stop.at) / 60));
  return (
    <article className="iq-card landscape-card iq-watching-block">
      <div className="img-box">
        {stop.still && <Image src={stop.still} alt="" fill sizes="24rem" />}
        <div className="iq-progress">
          <span style={{ width: `${(stop.at / stop.length) * 100}%` }} />
        </div>
      </div>
      <button type="button" className="add-to-wishlist-btn" aria-label={`Remove ${stop.title} from this row`} onClick={onForget}>
        <i className="ph ph-x" aria-hidden="true" />
      </button>
      <div className="card-description">
        <h3 className="iq-title">
          <Link href={`/watch/${stop.slug}${stop.episode ? `?episode=${stop.episode}` : ""}`}>{stop.title}</Link>
        </h3>
        <p className="card-facts">{left === 1 ? "1 minute left" : `${left} minutes left`}</p>
      </div>
    </article>
  );
};

export default ContinueWatchCard;

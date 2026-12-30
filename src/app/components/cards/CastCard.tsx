import Image from "@/components/Picture";
import Link from "next/link";

type Props = { person: { id: number; name: string; role: string; photo: string | null } };

const CastCard = ({ person }: Props) => (
  <div className="iq-cast">
    <div className="cast-images" aria-hidden="true">
      {person.photo ? <Image src={person.photo} alt="" width={112} height={112} /> : person.name.charAt(0)}
    </div>
    <div>
      <h3 className="cast-title">
        <Link className="text-reset" href={`/people/${person.id}`}>
          {person.name}
        </Link>
      </h3>
      <span className="person-cats">{person.role}</span>
    </div>
  </div>
);

export default CastCard;

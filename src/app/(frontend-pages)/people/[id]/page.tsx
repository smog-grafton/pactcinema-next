import type { Metadata } from "next";
import Image from "@/components/Picture";
import BreadcrumbWidget from "@/components/BreadcrumbWidget";
import CardStyle from "@/components/cards/CardStyle";
import { data } from "@/lib/api";
import type { Film } from "@/lib/types";

type Person = { id: number; name: string; role: string; bio: string | null; photo: string | null; films: Film[] };
type Props = { params: Promise<{ id: string }> };
const find = async ({ params }: Props) => data<Person>(`people/${encodeURIComponent((await params).id)}`);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const person = await find(props);
  return { title: person.name, alternates: { canonical: `/people/${person.id}` } };
}

export default async function PersonPage(props: Props) {
  const person = await find(props);
  return (
    <>
      <BreadcrumbWidget title={person.name} lead={person.bio}>
        {person.photo && <Image className="mt-4" src={person.photo} alt={person.name} width={200} height={200} style={{ objectFit: "cover", borderRadius: "var(--pact-frame)" }} />}
      </BreadcrumbWidget>
      <div className="container-fluid">
        <h2 className="main-title mb-4">Films here</h2>
        <div className="card-style-grid">
          {person.films.map((film) => (
            <CardStyle key={film.id} film={film} />
          ))}
        </div>
      </div>
    </>
  );
}

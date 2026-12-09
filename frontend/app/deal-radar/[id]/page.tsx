import Studio from "./Studio";

export default function SzenarioPage({ params }: { params: { id: string } }) {
  return <Studio id={params.id} />;
}

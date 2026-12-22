import Academy from "../academy";
export const dynamic = "force-dynamic";
type Params = { params: Promise<{ slug: string[] }> };
export async function generateMetadata({ params }: Params) {
  const [p] = (await params).slug;
  return {
    title:
      (
        {
          notes: "Note library",
          mocks: "Mock tests",
          net: "UGC NET/JRF",
          upsc: "UPSC Anthropology Optional",
          pyqs: "Previous-year questions",
        } as Record<string, string>
      )[p] || p.charAt(0).toUpperCase() + p.slice(1) + " · AnthroEdge Academy",
    robots: {
      index: [
        "net",
        "upsc",
        "mocks",
        "notes",
        "pyqs",
        "about",
        "help",
        "contact",
      ].includes(p),
    },
  };
}
export default async function Page({ params }: Params) {
  return <Academy initial={"/" + (await params).slug.join("/")} />;
}

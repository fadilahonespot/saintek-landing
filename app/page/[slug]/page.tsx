import { notFound } from "next/navigation";
import { getPageBySlug } from "@/lib/strapi";
import RenderSections from "@/app/components/sections/RenderSections";

type Props = { params: Promise<{ slug: string }> };

export default async function PageDetail({ params }: Props) {
  const { slug } = await params;
  const item = await getPageBySlug(slug);
  if (!item) notFound();

  // Jika ada sections (Page Builder), render secara dinamis
  if (item.sections && item.sections.length > 0) {
    return (
      <div className="flex flex-col">
        <RenderSections sections={item.sections} />
      </div>
    );
  }

  // Fallback ke Legacy Content (CKEditor/Text)
  const content =
    typeof item.content === "string"
      ? item.content
      : Array.isArray(item.content)
        ? (item.content as any)
          .map((b: { children?: { text?: string }[] }) =>
            b.children?.map((c) => c.text ?? "").join("")
          )
          .join("\n\n")
        : "";

  return (
    <article className="mx-auto max-w-3xl px-4 py-20">
      <h1 className="text-3xl lg:text-4xl font-bold text-slate-900 mb-2">
        {item.title ?? "Tanpa judul"}
      </h1>
      {item.publishedAt && (
        <time
          dateTime={item.publishedAt}
          className="mb-8 block text-base text-slate-500"
        >
          Diterbitkan pada {new Date(item.publishedAt).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </time>
      )}
      <div
        className="prose prose-lg prose-slate max-w-none prose-p:text-slate-700"
        dangerouslySetInnerHTML={
          typeof item.content === "string" && item.content.startsWith("<")
            ? { __html: item.content }
            : undefined
        }
      >
        {typeof content === "string" && !content.startsWith("<") ? (
          <p className="whitespace-pre-wrap">{content}</p>
        ) : null}
      </div>
    </article>
  );
}


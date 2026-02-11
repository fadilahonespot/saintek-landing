import { notFound } from "next/navigation";
import { getPageBySlug } from "@/lib/strapi";

type Props = { params: Promise<{ slug: string }> };

export default async function PageDetail({ params }: Props) {
  const { slug } = await params;
  const item = await getPageBySlug(slug);
  if (!item) notFound();

  const content =
    typeof item.content === "string"
      ? item.content
      : Array.isArray(item.content)
        ? item.content
          .map((b: { children?: { text?: string }[] }) =>
            b.children?.map((c) => c.text ?? "").join("")
          )
          .join("\n\n")
        : "";

  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          {item.title ?? "Tanpa judul"}
        </h1>
        {item.publishedAt && (
          <time
            dateTime={item.publishedAt}
            className="mt-2 block text-sm text-slate-500"
          >
            {new Date(item.publishedAt).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </time>
        )}
        <div
          className="prose prose-slate mt-6 max-w-none prose-p:text-slate-700"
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

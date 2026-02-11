import { notFound } from "next/navigation";
import { getLandingData } from "@/lib/strapi";

type Props = { params: Promise<{ slug: string }> };

export default async function ProdiDetail({ params }: Props) {
  const { slug } = await params;
  const campus = await getLandingData();
  const prodi = campus.programs.find((p) => p.slug === slug);
  if (!prodi) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
        {prodi.name}
      </h1>
      {prodi.faculty && (
        <p className="mt-2 text-slate-600 font-medium">{prodi.faculty}</p>
      )}
      <p className="mt-4 text-slate-600">
        Halaman detail program studi. Konten dapat diisi dari Strapi (Program) atau tetap pakai fallback di config.
      </p>
    </div>
  );
}

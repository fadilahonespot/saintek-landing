import { NextResponse } from "next/server";

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";
const RECAPTCHA_SECRET = process.env.RECAPTCHA_SECRET_KEY;

type Body = {
  articleDocumentId: string;
  authorName: string;
  authorEmail: string;
  content: string;
  recaptchaToken?: string;
};

async function verifyRecaptcha(token: string): Promise<boolean> {
  if (!RECAPTCHA_SECRET) return true;
  const res = await fetch("https://www.google.com/recaptcha/api/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ secret: RECAPTCHA_SECRET, response: token }),
  });
  const data = (await res.json()) as { success?: boolean };
  return data.success === true;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<Body>;
    const { articleDocumentId, authorName, authorEmail, content, recaptchaToken } = body;

    if (
      !articleDocumentId ||
      !authorName?.trim() ||
      !authorEmail?.trim() ||
      !content?.trim()
    ) {
      return NextResponse.json(
        { error: "Semua field wajib diisi (nama, email, komentar)." },
        { status: 400 }
      );
    }

    if (RECAPTCHA_SECRET) {
      if (!recaptchaToken?.trim()) {
        return NextResponse.json(
          { error: "Verifikasi captcha wajib. Silakan selesaikan \"Saya bukan robot\"." },
          { status: 400 }
        );
      }
      const valid = await verifyRecaptcha(recaptchaToken.trim());
      if (!valid) {
        return NextResponse.json(
          { error: "Verifikasi captcha gagal. Coba lagi atau muat ulang halaman." },
          { status: 400 }
        );
      }
    }

    const res = await fetch(`${STRAPI_URL}/api/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        data: {
          article: articleDocumentId,
          authorName: authorName.trim().slice(0, 200),
          authorEmail: authorEmail.trim().slice(0, 254),
          content: content.trim().slice(0, 2000),
        },
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[API comments] Strapi error:", res.status, text);
      return NextResponse.json(
        { error: "Gagal mengirim komentar. Coba lagi atau hubungi admin." },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[API comments]", e);
    return NextResponse.json(
      { error: "Terjadi kesalahan. Coba lagi nanti." },
      { status: 500 }
    );
  }
}

"use client";

import { useState, useRef } from "react";
import { ShieldCheck, AlertCircle } from "lucide-react";
import { RecaptchaWidget } from "./RecaptchaWidget";

const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? "";

type Props = {
  articleDocumentId: string;
  onSuccess?: () => void;
};

export function CommentForm({ articleDocumentId, onSuccess }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const recaptchaWidgetIdRef = useRef<number | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    if (RECAPTCHA_SITE_KEY && typeof window !== "undefined" && window.grecaptcha) {
      const token = recaptchaWidgetIdRef.current !== null
        ? window.grecaptcha.getResponse(recaptchaWidgetIdRef.current)
        : "";
      if (!token) {
        setMessage("Silakan selesaikan verifikasi \"Saya bukan robot\" sebelum mengirim.");
        return;
      }
    }

    setStatus("loading");
    try {
      const body: Record<string, string> = {
        articleDocumentId,
        authorName: name,
        authorEmail: email,
        content,
      };
      if (RECAPTCHA_SITE_KEY && typeof window !== "undefined" && window.grecaptcha && recaptchaWidgetIdRef.current !== null) {
        body.recaptchaToken = window.grecaptcha.getResponse(recaptchaWidgetIdRef.current);
      }
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error ?? "Gagal mengirim komentar.");
        return;
      }
      setStatus("success");
      setMessage("");
      setName("");
      setEmail("");
      setContent("");
      if (RECAPTCHA_SITE_KEY && window.grecaptcha && recaptchaWidgetIdRef.current !== null) {
        window.grecaptcha.reset(recaptchaWidgetIdRef.current);
      }
      onSuccess?.();
    } catch {
      setStatus("error");
      setMessage("Terjadi kesalahan. Coba lagi.");
    }
  }

  return (
    <div className="mt-6">
      {status === "success" && (
        <div
          className="mb-6 flex gap-3 rounded-xl border border-teal-200 bg-teal-50/50 p-4 text-teal-800"
          role="alert"
        >
          <ShieldCheck className="h-5 w-5 shrink-0 text-teal-600" aria-hidden />
          <div className="text-sm">
            <p className="font-medium">Komentar Anda telah berhasil ditambahkan.</p>
            <p className="mt-1 text-teal-700">
              Silakan muat ulang halaman ini untuk melihat komentar Anda. Terima kasih.
            </p>
          </div>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="comment-name" className="block text-sm font-medium text-slate-700">
            Nama <span className="text-red-500">*</span>
          </label>
          <input
            id="comment-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            placeholder="Nama Anda"
            disabled={status === "loading"}
          />
        </div>
        <div>
          <label htmlFor="comment-email" className="block text-sm font-medium text-slate-700">
            Email <span className="text-red-500">*</span>
          </label>
          <input
            id="comment-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            placeholder="email@contoh.com"
            disabled={status === "loading"}
          />
        </div>
        <div>
          <label htmlFor="comment-content" className="block text-sm font-medium text-slate-700">
            Komentar <span className="text-red-500">*</span>
          </label>
          <textarea
            id="comment-content"
            required
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            placeholder="Tulis komentar Anda..."
            disabled={status === "loading"}
          />
        </div>
        {RECAPTCHA_SITE_KEY && (
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700">Verifikasi</span>
            <RecaptchaWidget siteKey={RECAPTCHA_SITE_KEY} widgetIdRef={recaptchaWidgetIdRef} />
          </div>
        )}
        {message && status !== "success" && (
          <div className="flex gap-2 rounded-lg border border-red-200 bg-red-50/50 p-3 text-sm text-red-700" role="alert">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
            {message}
          </div>
        )}
        <button
          type="submit"
          disabled={status === "loading"}
          className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-700 disabled:opacity-60"
        >
          {status === "loading" ? "Mengirim..." : "Kirim komentar"}
        </button>
      </form>
    </div>
  );
}

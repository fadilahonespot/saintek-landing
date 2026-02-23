"use client";

import { useState, useCallback, useEffect } from "react";
import { Share2, MessageCircle, Copy, Check } from "lucide-react";

type Props = {
  title: string;
  /** Optional; if not provided, client will use current window URL */
  url?: string;
};

function encodeUrl(u: string) {
  return encodeURIComponent(u);
}

function encodeText(t: string) {
  return encodeURIComponent(t);
}

export function ArticleShare({ title, url: urlProp }: Props) {
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState(urlProp ?? "");

  // Fix hydration mismatch: update shareUrl after initial client render
  useEffect(() => {
    if (!urlProp && typeof window !== "undefined") {
      setShareUrl(window.location.href);
    }
  }, [urlProp]);

  const handleCopy = useCallback(() => {
    const u = typeof window !== "undefined" ? window.location.href : urlProp ?? "";
    navigator.clipboard.writeText(u).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [urlProp]);

  const linkWhatsApp = shareUrl
    ? `https://wa.me/?text=${encodeText(title + " " + shareUrl)}`
    : "#";
  const linkTwitter = shareUrl
    ? `https://twitter.com/intent/tweet?text=${encodeText(title)}&url=${encodeUrl(shareUrl)}`
    : "#";
  const linkFacebook = shareUrl
    ? `https://www.facebook.com/sharer/sharer.php?u=${encodeUrl(shareUrl)}`
    : "#";

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="flex items-center gap-2 text-sm font-medium text-slate-600">
        <Share2 className="h-4 w-4 text-teal-600" aria-hidden />
        Bagikan:
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={linkWhatsApp}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
          aria-label="Bagikan ke WhatsApp"
        >
          <MessageCircle className="h-4 w-4" />
          WhatsApp
        </a>
        <a
          href={linkTwitter}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
          aria-label="Bagikan ke X (Twitter)"
        >
          X
        </a>
        <a
          href={linkFacebook}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
          aria-label="Bagikan ke Facebook"
        >
          Facebook
        </a>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"
          aria-label="Salin tautan"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-teal-600" />
              Tersalin
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Salin tautan
            </>
          )}
        </button>
      </div>
    </div>
  );
}

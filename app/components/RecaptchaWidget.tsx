"use client";

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    grecaptcha?: {
      render: (container: HTMLElement, options: { sitekey: string }) => number;
      getResponse: (widgetId?: number) => string;
      reset: (widgetId?: number) => void;
    };
    onRecaptchaLoad?: () => void;
  }
}

type Props = {
  siteKey: string;
  widgetIdRef: React.MutableRefObject<number | null>;
};

export function RecaptchaWidget({ siteKey, widgetIdRef }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;

    window.onRecaptchaLoad = () => {
      setReady(true);
    };

    const script = document.createElement("script");
    script.src = `https://www.google.com/recaptcha/api.js?onload=onRecaptchaLoad&render=explicit`;
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
    return () => {
      delete window.onRecaptchaLoad;
    };
  }, [siteKey]);

  useEffect(() => {
    if (!ready || !window.grecaptcha || !containerRef.current || !siteKey) return;
    if (widgetIdRef.current !== null) return; // already rendered
    try {
      const id = window.grecaptcha.render(containerRef.current, { sitekey: siteKey });
      widgetIdRef.current = id;
    } catch (e) {
      console.error("reCAPTCHA render error:", e);
    }
  }, [ready, siteKey, widgetIdRef]);

  if (!siteKey) return null;
  return <div ref={containerRef} className="min-h-[78px]" />;
}

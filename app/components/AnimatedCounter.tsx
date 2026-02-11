"use client";

import { useEffect, useRef, useState } from "react";

interface AnimatedCounterProps {
  value: string;
  className?: string;
}

export function AnimatedCounter({ value, className = "" }: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = useState("0");
  const [hasAnimated, setHasAnimated] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (hasAnimated) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimated) {
            setHasAnimated(true);
            animateValue();
          }
        });
      },
      { threshold: 0.5 }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, [hasAnimated, value]);

  const animateValue = () => {
    // Extract numeric part and suffix (e.g., "1000+" -> 1000, "+")
    const match = value.match(/^([\d,.]+)(.*)$/);
    if (!match) {
      setDisplayValue(value);
      return;
    }

    const numericPart = match[1].replace(/,/g, "");
    const suffix = match[2] || "";
    const targetNum = parseFloat(numericPart);

    if (isNaN(targetNum)) {
      setDisplayValue(value);
      return;
    }

    const duration = 2000; // 2 seconds
    const steps = 60;
    const stepDuration = duration / steps;
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      const progress = currentStep / steps;
      // Ease out quad
      const easedProgress = 1 - (1 - progress) * (1 - progress);
      const currentValue = Math.round(targetNum * easedProgress);

      // Format with commas if original had them
      const formattedValue = match[1].includes(",")
        ? currentValue.toLocaleString("id-ID")
        : currentValue.toString();

      setDisplayValue(formattedValue + suffix);

      if (currentStep >= steps) {
        clearInterval(timer);
        // Ensure final value matches original
        setDisplayValue(value);
      }
    }, stepDuration);
  };

  return (
    <span ref={ref} className={className}>
      {displayValue}
    </span>
  );
}

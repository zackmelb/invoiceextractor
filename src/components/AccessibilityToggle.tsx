"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=${60 * 60 * 24 * 365}`;
}

const FONT_SIZES = [
  { value: "normal", label: "Normal text" },
  { value: "large", label: "Large text" },
  { value: "extra-large", label: "Extra-large text" },
];

export function AccessibilityToggle({
  initialFontSize,
  initialHighContrast,
}: {
  initialFontSize: string;
  initialHighContrast: boolean;
}) {
  const router = useRouter();
  const [fontSize, setFontSize] = useState(initialFontSize);
  const [highContrast, setHighContrast] = useState(initialHighContrast);

  function changeFontSize(value: string) {
    setFontSize(value);
    setCookie("fontSize", value);
    router.refresh();
  }

  function toggleContrast() {
    const next = !highContrast;
    setHighContrast(next);
    setCookie("highContrast", String(next));
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="mb-2 text-lg font-semibold">Text size</p>
        <div className="flex flex-wrap gap-3">
          {FONT_SIZES.map((option) => (
            <button
              key={option.value}
              onClick={() => changeFontSize(option.value)}
              className={
                "big-tap-target rounded-lg px-5 py-2 text-lg font-semibold " +
                (fontSize === option.value
                  ? "bg-brand-600 text-white"
                  : "bg-brand-50 text-brand-800 hover:bg-brand-100")
              }
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-lg font-semibold">High contrast</p>
        <button
          onClick={toggleContrast}
          className={
            "big-tap-target rounded-lg px-5 py-2 text-lg font-semibold " +
            (highContrast ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-800 hover:bg-brand-100")
          }
        >
          {highContrast ? "Turn off high contrast" : "Turn on high contrast"}
        </button>
      </div>
    </div>
  );
}

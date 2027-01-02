import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import type { KeyboardEvent } from "react";

type Props = {
  value: string;
  className: string;
  placeholder: string;
  spellCheck: boolean;
  ariaLabel: string;
  onChange: (value: string) => void;
  onKeyDown: (e: KeyboardEvent<HTMLTextAreaElement>) => void;
  onFocus: () => void;
  onElement: (el: HTMLTextAreaElement | null) => void;
};

export default function AutoTextarea({
  value,
  className,
  placeholder,
  spellCheck,
  ariaLabel,
  onChange,
  onKeyDown,
  onFocus,
  onElement,
}: Props) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  const resize = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  useLayoutEffect(() => {
    resize();
  }, [value, className, resize]);

  useEffect(() => {
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [resize]);

  return (
    <textarea
      ref={(el) => {
        ref.current = el;
        onElement(el);
      }}
      rows={1}
      className={className}
      value={value}
      placeholder={placeholder}
      spellCheck={spellCheck}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
    />
  );
}
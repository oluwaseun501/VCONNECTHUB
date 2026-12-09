import { useRef } from "react";

/* One shared 4-box transaction PIN input for all VTU screens. */
export default function PinInput({ value = "", onChange, disabled = false, autoFocus = false }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 4 }, (_, i) => value[i] ?? "");

  const setAt = (i, digit) => {
    const arr = digits.slice();
    arr[i] = digit;
    onChange(arr.join("").slice(0, 4));
  };

  const handleChange = (i, e) => {
    const digit = e.target.value.replace(/\D/g, "").slice(-1);
    if (!digit) {
      setAt(i, "");
      return;
    }
    setAt(i, digit);
    if (i < 3) refs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      e.preventDefault();
      setAt(i - 1, "");
      refs.current[i - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    refs.current[Math.min(pasted.length, 3)]?.focus();
  };

  return (
    <div className="flex gap-3 justify-center">
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="password"
          inputMode="numeric"
          autoComplete="off"
          autoFocus={autoFocus && i === 0}
          maxLength={1}
          value={digit}
          disabled={disabled}
          aria-label={`PIN digit ${i + 1}`}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-2 text-center text-xl font-bold text-foreground outline-none transition-all
            ${
              digit
                ? "border-primary bg-primary/10 shadow-[0_0_0_3px_hsl(var(--primary)/0.15)]"
                : "border-border bg-muted/50 focus:border-primary focus:shadow-[0_0_0_3px_hsl(var(--primary)/0.12)]"
            }
            disabled:opacity-40 disabled:cursor-not-allowed`}
        />
      ))}
    </div>
  );
}
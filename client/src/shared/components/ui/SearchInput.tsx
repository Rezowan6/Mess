import { useDebounce } from "@/shared/hooks/useDebounce";
import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Input } from "./Input";
import { TypingText } from "./TypingText";

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  placeholderTexts?: string[];
  debounce?: boolean;
}

export const SearchInput = ({
  value,
  onChange,
  placeholder,
  placeholderTexts,
  debounce = true,
}: Props) => {
  const [input, setInput] = useState(value);
  const latestInput = useRef(input);

  const debouncedValue = useDebounce(input, 600);

  // Keep the controlled value current before a pending debounce can emit.
  useEffect(() => {
    latestInput.current = value;
    setInput((current) => (current === value ? current : value));
  }, [value]);

  // Only trigger delayed updates when debounce is enabled.
  useEffect(() => {
    if (
      debounce &&
      debouncedValue === latestInput.current &&
      debouncedValue !== value
    ) {
      onChange(debouncedValue);
    }
  }, [debounce, debouncedValue, value, onChange]);

  const handleInputChange = (nextValue: string) => {
    latestInput.current = nextValue;
    setInput(nextValue);

    if (!debounce) {
      onChange(nextValue);
    }
  };

  return (
    <div className="relative">
      <Input
        leftIcon={<Search size={18} />}
        value={input}
        placeholder={
          placeholderTexts?.length ? "" : `Search ${placeholder || "member"}...`
        }
        onChange={(e) => handleInputChange(e.target.value)}
      />

      {!input && placeholderTexts?.length ? (
        <div className="pointer-events-none absolute inset-y-0 left-10 right-3 flex items-center overflow-hidden text-theme-text-muted">
          <TypingText
            texts={placeholderTexts}
            prefix="Search by"
            typeSpeed={100}
            backSpeed={60}
            backDelay={1000}
            loop
            showCursor
            className="truncate text-sm text-theme-text-muted"
          />
        </div>
      ) : null}
    </div>
  );
};

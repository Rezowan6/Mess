import clsx from "clsx";
import { ChevronDown } from "lucide-react";
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";

import type { Permission } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";

export interface SelectOption {
  label: string;
  value: string | number;
  disabled?: boolean;
}

type SelectSize = "sm" | "md";

interface SelectProps extends Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  "size"
> {
  label?: string;
  error?: string;
  helperText?: string;
  options: SelectOption[];
  placeholder?: string;
  leftIcon?: ReactNode;
  fullWidth?: boolean;
  permission?: Permission;
  tooltip?: string;
  isLoading?: boolean;
  isValid?: boolean;
  loadingText?: string;
  /** sm is for tables and toolbars */
  size?: SelectSize;
}

const LIST_GAP = 4;
const VIEWPORT_PADDING = 8;
const MAX_LIST_HEIGHT = 256;
const MIN_LIST_HEIGHT = 120;

const TRIGGER_SIZE: Record<SelectSize, string> = {
  sm: "px-2.5 py-1.5 text-xs",
  md: "px-3 py-2",
};

const OPTION_SIZE: Record<SelectSize, string> = {
  sm: "px-2.5 py-1.5 text-xs",
  md: "px-3 py-1.5 text-sm",
};

interface ListPosition {
  top?: number;
  bottom?: number;
  left: number;
  minWidth: number;
  maxWidth: number;
  maxHeight: number;
}

interface Popup {
  position: ListPosition;
  /** Where the list is rendered. Normally the body. */
  root: HTMLElement;
}

// The list is placed with fixed coordinates, so no overflow container can cut it off
const computePosition = (anchor: HTMLElement): ListPosition => {
  const rect = anchor.getBoundingClientRect();

  const spaceBelow =
    window.innerHeight - rect.bottom - VIEWPORT_PADDING - LIST_GAP;
  const spaceAbove = rect.top - VIEWPORT_PADDING - LIST_GAP;

  // Open upwards only when there is little room below and more room above
  const openUp = spaceBelow < MIN_LIST_HEIGHT && spaceAbove > spaceBelow;
  const available = openUp ? spaceAbove : spaceBelow;

  const left = Math.max(
    VIEWPORT_PADDING,
    Math.min(rect.left, window.innerWidth - rect.width - VIEWPORT_PADDING),
  );

  return {
    ...(openUp
      ? { bottom: window.innerHeight - rect.top + LIST_GAP }
      : { top: rect.bottom + LIST_GAP }),
    left,
    minWidth: rect.width,
    maxWidth: window.innerWidth - left - VIEWPORT_PADDING,
    maxHeight: Math.min(MAX_LIST_HEIGHT, Math.max(available, 96)),
  };
};

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      error,
      helperText,
      options,
      placeholder,
      leftIcon,
      fullWidth = true,
      required,
      disabled,
      permission,
      tooltip,
      isLoading = false,
      isValid,
      loadingText = "Loading...",
      size = "md",
      className,
      id,
      value,
      defaultValue,
      onChange,
      "aria-label": ariaLabel,
      ...props
    },
    ref,
  ) => {
    const { can } = useRBAC();

    const generatedId = useId();
    const triggerId = id ?? `${generatedId}-trigger`;
    const labelId = `${generatedId}-label`;
    const listId = `${generatedId}-list`;

    const anchorRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    const [popup, setPopup] = useState<Popup | null>(null);
    const isOpen = popup !== null;

    const initialValue =
      value !== undefined
        ? String(value)
        : defaultValue !== undefined
          ? String(defaultValue)
          : "";

    const [internalValue, setInternalValue] = useState(initialValue);

    const selectedValue = value !== undefined ? String(value) : internalValue;

    const selectedOption = options.find(
      (option) => String(option.value) === selectedValue,
    );

    const isInteractive = !disabled && !isLoading;

    // While the list is open: keep it attached on scroll and resize, and close it on an outside press
    useEffect(() => {
      if (!isOpen) return;

      const reposition = (event: Event) => {
        // Scrolling the list itself must not move it
        if (
          event.target instanceof Node &&
          listRef.current?.contains(event.target)
        ) {
          return;
        }

        const anchor = anchorRef.current;

        if (anchor) {
          setPopup(
            (current) =>
              current && { ...current, position: computePosition(anchor) },
          );
        }
      };

      // The list is in a portal, so "inside" means the trigger OR the list
      const handlePointerDown = (event: PointerEvent) => {
        const target = event.target as Node;

        if (
          anchorRef.current?.contains(target) ||
          listRef.current?.contains(target)
        ) {
          return;
        }

        setPopup(null);
      };

      window.addEventListener("resize", reposition);
      window.addEventListener("scroll", reposition, true);
      document.addEventListener("pointerdown", handlePointerDown);

      return () => {
        window.removeEventListener("resize", reposition);
        window.removeEventListener("scroll", reposition, true);
        document.removeEventListener("pointerdown", handlePointerDown);
      };
    }, [isOpen]);

    // Move the focus into the list when it opens: the chosen option, or the first one
    useEffect(() => {
      if (!isOpen) return;

      const items = Array.from(
        listRef.current?.querySelectorAll<HTMLButtonElement>(
          '[role="option"]:not(:disabled)',
        ) ?? [],
      );

      (
        items.find((item) => item.getAttribute("aria-selected") === "true") ??
        items[0]
      )?.focus();
    }, [isOpen]);

    // All hooks are above this line, so the early return is safe
    if (permission && !can(permission)) {
      return null;
    }

    const openList = () => {
      const anchor = anchorRef.current;

      if (!anchor || !isInteractive) return;

      setPopup({
        position: computePosition(anchor),
        // Inside a native <dialog> the list must live in the dialog,
        // otherwise it would be hidden behind it
        root: anchor.closest("dialog") ?? document.body,
      });
    };

    const closeList = (returnFocus = false) => {
      setPopup(null);

      if (returnFocus) buttonRef.current?.focus();
    };

    const handleSelect = (option: SelectOption) => {
      if (option.disabled || !isInteractive) return;

      const nextValue = String(option.value);

      if (value === undefined) {
        setInternalValue(nextValue);
      }

      const syntheticEvent = {
        target: { value: nextValue, name: props.name },
        currentTarget: { value: nextValue, name: props.name },
      } as ChangeEvent<HTMLSelectElement>;

      onChange?.(syntheticEvent);

      closeList(true);
    };

    const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        openList();
      }
    };

    const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      const items = Array.from(
        listRef.current?.querySelectorAll<HTMLButtonElement>(
          '[role="option"]:not(:disabled)',
        ) ?? [],
      );

      const index = items.findIndex((item) => item === document.activeElement);

      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          items[Math.min(index + 1, items.length - 1)]?.focus();
          break;

        case "ArrowUp":
          event.preventDefault();
          items[Math.max(index - 1, 0)]?.focus();
          break;

        case "Home":
          event.preventDefault();
          items[0]?.focus();
          break;

        case "End":
          event.preventDefault();
          items[items.length - 1]?.focus();
          break;

        case "Escape":
          event.preventDefault();
          closeList(true);
          break;

        case "Tab":
          closeList();
          break;
      }
    };

    const selectElement = (
      <div className="relative w-full">
        <div
          ref={anchorRef}
          className={clsx(
            "flex w-full min-w-0 items-center rounded-theme-md border bg-theme-input transition-all duration-200",
            error
              ? "border-theme-danger"
              : isValid
                ? "border-theme-success"
                : isOpen
                  ? "border-theme-input-focus"
                  : "border-theme-input-border",
            disabled && "cursor-not-allowed opacity-60",
          )}
        >
          {leftIcon && (
            <span className="shrink-0 text-theme-text-muted">{leftIcon}</span>
          )}

          <button
            ref={buttonRef}
            id={triggerId}
            type="button"
            disabled={!isInteractive}
            onClick={() => (isOpen ? closeList() : openList())}
            onKeyDown={handleTriggerKeyDown}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listId : undefined}
            aria-labelledby={label ? labelId : undefined}
            aria-label={label ? undefined : ariaLabel}
            className={clsx(
              "flex w-full items-center justify-between gap-1 bg-transparent text-left outline-none",
              TRIGGER_SIZE[size],
              isInteractive ? "cursor-pointer" : "cursor-not-allowed",
              className,
            )}
          >
            <span
              className={clsx(
                "truncate",
                selectedOption ? "text-theme-text" : "text-theme-text-muted",
              )}
            >
              {isLoading
                ? loadingText
                : selectedOption?.label || placeholder || "Select..."}
            </span>

            <ChevronDown
              size={size === "sm" ? 14 : 16}
              aria-hidden="true"
              className={clsx(
                "shrink-0 text-theme-text-muted transition-transform duration-200",
                isOpen && "rotate-180",
              )}
            />
          </button>
        </div>

        {popup &&
          createPortal(
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              tabIndex={-1}
              aria-labelledby={label ? labelId : undefined}
              aria-label={label ? undefined : (ariaLabel ?? placeholder)}
              onKeyDown={handleListKeyDown}
              style={{
                position: "fixed",
                top: popup.position.top,
                bottom: popup.position.bottom,
                left: popup.position.left,
                minWidth: popup.position.minWidth,
                maxWidth: popup.position.maxWidth,
                maxHeight: popup.position.maxHeight,
              }}
              className="z-999 space-y-0.5 overflow-y-auto overscroll-contain rounded-theme-lg border border-theme-border bg-theme-surface-raised p-1 shadow-theme-lg"
            >
              {options.length ? (
                options.map((option) => {
                  const isSelected = String(option.value) === selectedValue;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      tabIndex={-1}
                      aria-selected={isSelected}
                      disabled={option.disabled}
                      onClick={() => handleSelect(option)}
                      className={clsx(
                        "block w-full rounded-theme-md text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-info/40",
                        OPTION_SIZE[size],
                        option.disabled
                          ? "cursor-not-allowed opacity-50"
                          : isSelected
                            ? "bg-theme-surface font-semibold text-theme-accent"
                            : "text-theme-text hover:bg-theme-surface-hover focus-visible:bg-theme-surface-hover",
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })
              ) : (
                <div className="px-3 py-2 text-sm text-theme-text-muted">
                  No options available
                </div>
              )}
            </div>,
            popup.root,
          )}

        {/* Hidden native select keeps form/ref compatibility */}
        <select
          ref={ref}
          value={selectedValue}
          onChange={onChange}
          disabled={!isInteractive}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute h-0 w-0 opacity-0"
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}

          {options.map((option) => (
            <option
              key={option.value}
              value={String(option.value)}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>
      </div>
    );

    return (
      <div className={clsx("space-y-1", fullWidth && "w-full")}>
        {label && (
          <label id={labelId} htmlFor={triggerId} className="block px-1">
            <span
              className={clsx(
                "text-sm font-medium",
                error
                  ? "text-theme-danger"
                  : isValid
                    ? "text-theme-success"
                    : "text-theme-text",
              )}
            >
              {label}
              {required && !isValid && (
                <span className="ml-1 text-theme-danger" aria-hidden="true">
                  *
                </span>
              )}
            </span>
          </label>
        )}

        {tooltip ? (
          <div className="group relative w-full">
            {selectElement}

            <span
              role="tooltip"
              className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-theme-sm bg-theme-tooltip px-2 py-1 text-xs text-theme-tooltip-text opacity-0 shadow-theme-md transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100"
            >
              {tooltip}
            </span>
          </div>
        ) : (
          selectElement
        )}

        {error ? (
          <p role="alert" className="text-sm text-theme-danger">
            {error}
          </p>
        ) : (
          helperText && (
            <p className="text-sm text-theme-text-muted">{helperText}</p>
          )
        )}
      </div>
    );
  },
);

Select.displayName = "Select";

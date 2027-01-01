import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Check, GripVertical, Pencil, X } from "lucide-react";
import { formatNumber, parseAmount, PRESET_COLORS } from "../utils/finance";
import { useI18n } from "../i18n";

interface EditableNameProps {
  name: string;
  onChange: (name: string) => void;
  label?: string;
  className?: string;
  autoEdit?: boolean;
  onEditingChange?: (editing: boolean) => void;
}

export function EditableName({
  name,
  onChange,
  label = "Position",
  className = "",
  autoEdit = false,
  onEditingChange,
}: EditableNameProps) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);

  useEffect(() => {
    if (!editing) setDraft(name);
  }, [name, editing]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  useEffect(() => {
    if (autoEdit) {
      cancelRef.current = false;
      setDraft(name);
      setEditing(true);
    } else if (editing) {
      setEditing(false);
    }
    // Only react to a new automatic-edit request, not to draft changes.
  }, [autoEdit]);

  const commit = () => {
    if (cancelRef.current) return;
    const nextName = draft.trim() || name;
    onChange(nextName.slice(0, 80));
    setDraft(nextName);
    setEditing(false);
    onEditingChange?.(false);
  };

  const startEditing = () => {
    cancelRef.current = false;
    setEditing(true);
    onEditingChange?.(true);
  };

  const cancel = () => {
    cancelRef.current = true;
    setDraft(name);
    setEditing(false);
    onEditingChange?.(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    commit();
  };

  if (editing) {
    return (
      <form className={`editable-name-form ${className}`} onSubmit={submit}>
        <input
          ref={inputRef}
          value={draft}
          draggable={false}
          maxLength={80}
          aria-label={t("Name von {label} ändern", { label })}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            if (!cancelRef.current) commit();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              cancel();
            }
          }}
        />
        <button type="submit" className="icon-button small" aria-label={t("Namen speichern")}>
          <Check size={15} />
        </button>
        <button
          type="button"
          className="icon-button small"
          aria-label={t("Ändern abbrechen")}
          onMouseDown={(event) => event.preventDefault()}
          onClick={cancel}
        >
          <X size={15} />
        </button>
      </form>
    );
  }

  return (
    <div className={`editable-name ${className}`}>
      <span title={name}>{name}</span>
      <button
        type="button"
        className="icon-button small edit-name-button"
        aria-label={t("Name von {label} ändern", { label })}
        title={t("Namen ändern")}
        onClick={startEditing}
      >
        <Pencil size={15} />
      </button>
    </div>
  );
}

interface AmountInputProps {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  label: string;
  readOnly?: boolean;
  className?: string;
}

export function AmountInput({
  id,
  value,
  onChange,
  label,
  readOnly = false,
  className = "",
}: AmountInputProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(formatNumber(value));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) setDraft(formatNumber(value));
  }, [value]);

  if (readOnly) {
    return (
      <div className={`amount-input amount-static ${className}`} title={t("Summe der Unterpositionen")}>
        <span>{formatNumber(value)}</span>
        <span className="amount-unit">€</span>
      </div>
    );
  }

  return (
    <div className={`amount-input ${className}`}>
      <input
        id={id}
        type="text"
        draggable={false}
        inputMode="decimal"
        autoComplete="off"
        value={draft}
        aria-label={label}
        onFocus={() => {
          focusedRef.current = true;
          const input = document.activeElement as HTMLInputElement | null;
          input?.select();
        }}
        onChange={(event) => {
          const nextDraft = event.target.value;
          setDraft(nextDraft);
          const parsed = parseAmount(nextDraft);
          if (parsed !== null) onChange(Math.min(1_000_000_000, Math.max(0, parsed)));
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
        onBlur={() => {
          focusedRef.current = false;
          setDraft(formatNumber(value));
        }}
      />
      <span className="amount-unit">€</span>
    </div>
  );
}

interface DragHandleProps {
  label: string;
  onMove: (direction: -1 | 1) => void;
}

export function DragHandle({ label, onMove }: DragHandleProps) {
  const { t } = useI18n();
  return (
    <span
      className="drag-handle"
      role="button"
      tabIndex={0}
      draggable={false}
      aria-label={t(label)}
      title={t("Zum Sortieren ziehen oder mit den Pfeiltasten verschieben")}
      onKeyDown={(event) => {
        if (event.key === "ArrowUp") {
          event.preventDefault();
          onMove(-1);
        }
        if (event.key === "ArrowDown") {
          event.preventDefault();
          onMove(1);
        }
      }}
    >
      <GripVertical size={16} />
    </span>
  );
}

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  label: string;
}

export function ColorPicker({ value, onChange, label }: ColorPickerProps) {
  const { t } = useI18n();
  const colorValue = /^#[0-9a-f]{6}$/i.test(value) ? value : "#3592c6";
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className="color-picker" ref={rootRef}>
      <button
        type="button"
        className="color-picker-trigger"
        aria-label={t("Farbe für {name}", { name: label })}
        aria-expanded={open}
        title={t("Farbe für {name}", { name: label })}
        onClick={() => setOpen((current) => !current)}
      >
        <span
          className="color-picker-swatch"
          style={{ backgroundColor: colorValue }}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          className="color-popover"
          role="dialog"
          aria-label={t("Farbe für {name}", { name: label })}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <span className="color-popover-title">{label}</span>
          <div className="color-preset-grid" aria-label={t("Preset-Farben")}>
            {PRESET_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                className={`color-preset-dot ${colorValue === color ? "selected" : ""}`}
                style={{ backgroundColor: color }}
                aria-label={t("Farbe {color} auswählen", { color })}
                aria-pressed={colorValue === color}
                title={color}
                onClick={() => {
                  onChange(color);
                  setOpen(false);
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface IconButtonProps {
  label: string;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}

export function IconButton({ label, onClick, children, className = "", disabled = false }: IconButtonProps) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      className={`icon-button ${className}`}
      aria-label={t(label)}
      title={t(label)}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

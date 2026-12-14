import type { ReactNode } from "react";
import { CustomSelect } from "@/components/ui/custom-select";

export function FieldLabel({
  children,
  required,
  htmlFor,
}: {
  children: ReactNode;
  required?: boolean;
  htmlFor?: string;
}) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-navy">
      {children}
      {required ? <span className="text-danger"> *</span> : null}
    </label>
  );
}

export function FieldInput({
  id,
  label,
  required,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  id: string;
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <input
        id={id}
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </div>
  );
}

export function FieldTextarea({
  id,
  label,
  required,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <textarea
        id={id}
        value={value}
        required={required}
        placeholder={placeholder}
        rows={3}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </div>
  );
}

export function FieldSelect({
  label,
  required,
  value,
  onChange,
  options,
  placeholder,
  disabled,
  searchable,
  searchPlaceholder,
}: {
  /** Accepted for parity with FieldInput; CustomSelect has no input to bind. */
  id?: string;
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
}) {
  const enableSearch = searchable ?? options.length > 12;
  return (
    <div>
      <FieldLabel required={required}>{label}</FieldLabel>
      <CustomSelect
        value={value}
        onChange={onChange}
        placeholder={placeholder ?? "Select…"}
        disabled={disabled}
        searchable={enableSearch}
        searchPlaceholder={searchPlaceholder}
        options={options.map((option) => ({ value: option, label: option }))}
      />
    </div>
  );
}

export function SectionIntro({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-6">
      {eyebrow ? (
        <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="mt-1 text-xl font-semibold text-navy">{title}</h2>
      <p className="mt-1.5 text-sm text-muted">{description}</p>
    </div>
  );
}

export function NoteCard({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
      {children}
    </div>
  );
}

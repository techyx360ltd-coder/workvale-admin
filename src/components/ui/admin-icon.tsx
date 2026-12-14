import type { LucideIcon, LucideProps } from "lucide-react";

/** Stroke width for Lucide icons across the admin shell. */
export const ADMIN_ICON_STROKE = 1.75;

export type AdminIconProps = Pick<LucideProps, "className" | "size">;

export function createAdminIcon(Icon: LucideIcon) {
  return function AdminIcon({ className, size }: AdminIconProps) {
    return (
      <Icon
        className={className}
        size={size}
        strokeWidth={ADMIN_ICON_STROKE}
        aria-hidden
      />
    );
  };
}
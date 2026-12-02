import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const tones = {
  error: { icon: AlertCircle, className: "border-danger/25 bg-danger-soft text-danger" },
  success: { icon: CheckCircle2, className: "border-success/25 bg-success-soft text-success" },
  info: { icon: Info, className: "border-brand/20 bg-brand-soft text-brand-strong" },
  warning: { icon: AlertCircle, className: "border-warning-border bg-warning-soft text-warning" },
} as const;

export function FormAlert({
  tone = "error",
  children,
  className,
}: {
  tone?: keyof typeof tones;
  children: React.ReactNode;
  className?: string;
}) {
  const { icon: Icon, className: toneClass } = tones[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex gap-2.5 rounded-md border px-3.5 py-3 text-sm", toneClass, className)}
    >
      <Icon className="mt-px size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

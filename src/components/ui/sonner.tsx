"use client";

import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = (props: ToasterProps) => (
  <Sonner
    theme="light"
    position="bottom-center"
    className="toaster group"
    icons={{
      success: <CircleCheckIcon className="size-4 text-success" />,
      info: <InfoIcon className="size-4 text-info" />,
      warning: <TriangleAlertIcon className="size-4 text-warning" />,
      error: <OctagonXIcon className="size-4 text-danger" />,
      loading: <Loader2Icon className="size-4 animate-spin" />,
    }}
    style={
      {
        "--normal-bg": "var(--color-fg)",
        "--normal-text": "var(--color-fg-inverse)",
        "--normal-border": "var(--color-fg)",
        "--border-radius": "var(--radius-md)",
        zIndex: "var(--z-toast)",
      } as React.CSSProperties
    }
    toastOptions={{ classNames: { toast: "font-sans shadow-lg" } }}
    {...props}
  />
);

export { Toaster };

"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4" />
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <OctagonXIcon className="size-4" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
          // Sonner por padrão usa a mesma cor neutra (--normal-*) pra todo tipo — sem isso, sucesso,
          // erro e aviso ficam visualmente idênticos, só o ícone muda.
          success:
            "!bg-emerald-50 !text-emerald-800 !border-emerald-300 dark:!bg-emerald-950 dark:!text-emerald-300 dark:!border-emerald-800",
          error:
            "!bg-red-50 !text-red-800 !border-red-300 dark:!bg-red-950 dark:!text-red-300 dark:!border-red-800",
          warning:
            "!bg-amber-50 !text-amber-800 !border-amber-300 dark:!bg-amber-950 dark:!text-amber-300 dark:!border-amber-800",
          info: "!bg-blue-50 !text-blue-800 !border-blue-300 dark:!bg-blue-950 dark:!text-blue-300 dark:!border-blue-800",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }

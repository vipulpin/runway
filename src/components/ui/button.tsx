import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

/**
 * Button (shadcn/ui pattern). `asChild` lets a Next <Link> look like a button
 * while staying a real link for screen readers and keyboard users.
 * Press feedback: scale 0.98 over 120 ms (docs/04 motion table); instant under reduced motion.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-[color,background-color,border-color,transform] duration-[120ms] ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-brand text-brand-ink shadow-[0_6px_16px_-8px_rgb(87_75_176/0.6)] hover:bg-brand/90",
        secondary: "border border-border-strong bg-surface text-ink hover:bg-bg",
        ghost: "text-ink hover:bg-ink/5",
      },
      size: {
        // 44 px tall: comfortable touch target (WCAG 2.5.8 needs 24 px minimum).
        default: "h-11 px-5 text-base",
        sm: "h-9 px-3 text-sm",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { buttonVariants };

import { Link } from "@tanstack/react-router";
import { LayoutGrid, Map, Phone, Sparkles, TreePine } from "lucide-react";

export const PHONE_DISPLAY = "+7 (495) 000-00-00";
export const PHONE_HREF = "tel:+74950000000";

export function SiteHeader({ transparent = false }: { transparent?: boolean }) {
  return (
    <header
      className={
        transparent
          ? "absolute inset-x-0 top-0 z-30 text-overlay-foreground"
          : "sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md"
      }
    >
      <div className="container-page flex h-16 items-center justify-between gap-4 md:h-20">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <TreePine className="size-5" aria-hidden />
          </span>
          <span className="font-display text-2xl leading-none">СнимиДом</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm font-medium md:gap-2">
          <Link
            to="/catalog"
            className="flex items-center gap-1.5 rounded-full px-3 py-2 transition-colors hover:bg-foreground/10"
          >
            <LayoutGrid className="size-4" aria-hidden />
            <span className="sr-only sm:not-sr-only">Каталог</span>
          </Link>
          <Link
            to="/catalog"
            search={{ view: "map" }}
            className="flex items-center gap-1.5 rounded-full px-3 py-2 transition-colors hover:bg-foreground/10"
          >
            <Map className="size-4" aria-hidden />
            <span className="sr-only sm:not-sr-only">Карта</span>
          </Link>
          <Link
            to="/podbor"
            className="flex items-center gap-1.5 rounded-full px-3 py-2 transition-colors hover:bg-foreground/10"
          >
            <Sparkles className="size-4" aria-hidden />
            <span>Подбор</span>
          </Link>
          <a
            href={PHONE_HREF}
            className="hidden items-center gap-1.5 rounded-full px-3 py-2 transition-colors hover:bg-foreground/10 md:flex"
          >
            <Phone className="size-4" aria-hidden />
            {PHONE_DISPLAY}
          </a>
        </nav>
      </div>
    </header>
  );
}

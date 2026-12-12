import { Link } from "@tanstack/react-router";
import { TreePine } from "lucide-react";

import { PHONE_DISPLAY, PHONE_HREF } from "@/components/site/SiteHeader";

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-forest text-forest-foreground">
      <div className="container-page grid gap-10 py-14 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2">
            <TreePine className="size-6" aria-hidden />
            <span className="font-display text-3xl">СнимиДом</span>
          </div>
          <p className="mt-3 max-w-xs text-sm opacity-80">
            Аренда домов и коттеджей в Москве и Московской области для отдыха, праздников и
            корпоративов.
          </p>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <span className="text-xs uppercase tracking-widest opacity-60">Разделы</span>
          <Link to="/" className="hover:underline">
            Главная
          </Link>
          <Link to="/catalog" className="hover:underline">
            Каталог домов
          </Link>
          <Link to="/catalog" search={{ view: "map" }} className="hover:underline">
            Дома на карте
          </Link>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <span className="text-xs uppercase tracking-widest opacity-60">Связаться</span>
          <a href={PHONE_HREF} className="font-display text-2xl hover:underline">
            {PHONE_DISPLAY}
          </a>
          <span className="opacity-80">Ежедневно с 9:00 до 22:00</span>
        </div>
      </div>
      <div className="border-t border-forest-foreground/15 py-5 text-center text-xs opacity-60">
        © {2026} Загородом
      </div>
    </footer>
  );
}

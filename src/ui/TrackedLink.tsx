"use client";

import type { ReactNode } from "react";
import { trackPromo } from "./track";

/** Ссылка в Telegram-бота с промо-страницы, которая отмечает нажатие в статистике. */
export function TrackedLink({ href, source, className, children }: { href: string; source: string; className?: string; children: ReactNode }) {
  return (
    <a href={href} className={className} onClick={() => trackPromo("cta_main", source)}>
      {children}
    </a>
  );
}

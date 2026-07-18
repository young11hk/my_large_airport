"use client";

import type { KeyboardEvent, MouseEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";

type ClickableCardProps = {
  href: string;
  className: string;
  children: ReactNode;
  ariaLabel: string;
};

export default function ClickableCard({ href, className, children, ariaLabel }: ClickableCardProps) {
  const router = useRouter();

  function shouldIgnoreTarget(target: EventTarget | null) {
    if (!(target instanceof HTMLElement)) {
      return false;
    }

    return Boolean(target.closest("a, button, input, textarea, select, label"));
  }

  function handleClick(event: MouseEvent<HTMLElement>) {
    if (shouldIgnoreTarget(event.target)) {
      return;
    }

    router.push(href, { scroll: true });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    if (shouldIgnoreTarget(event.target)) {
      return;
    }

    event.preventDefault();
    router.push(href, { scroll: true });
  }

  return (
    <article
      className={className}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="link"
      aria-label={ariaLabel}
    >
      {children}
    </article>
  );
}

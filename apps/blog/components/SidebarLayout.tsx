import type { ReactNode } from "react";

type SidebarLayoutProps = {
  main: ReactNode;
  sidebar: ReactNode;
};

export default function SidebarLayout({ main, sidebar }: SidebarLayoutProps) {
  return (
    <section className="layout">
      <div className="main-column">{main}</div>

      <aside className="panel sidebar-panel">
        <div className="sidebar-panel-content">{sidebar}</div>
      </aside>
    </section>
  );
}

import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";

export type Me = NonNullable<FunctionReturnType<typeof api.users.me>>;

type Props = { title: string; intro?: string; children: React.ReactNode; wide?: boolean };

// Cadrul comun al paginilor (Favorite, Contul meu, Locurile mele, Admin).
export function PageShell({ title, intro, children, wide }: Props) {
  return (
    <main className="pg-page">
      <div className={`pg-inner ${wide ? "pg-inner-wide" : ""}`}>
        <h1>{title}</h1>
        {intro && <p className="muted pg-intro">{intro}</p>}
        {children}
      </div>
    </main>
  );
}

// mesajul pentru pagini care cer cont / rol; `me` e undefined cat timp se incarca
export function Gate({
  me,
  need,
  title,
  children,
}: {
  me: Me | null | undefined;
  need: "user" | "admin" | "owner";
  title: string;
  children: (me: Me) => React.ReactNode;
}) {
  if (me === undefined) {
    return (
      <PageShell title={title}>
        <p className="muted">Se încarcă...</p>
      </PageShell>
    );
  }
  if (me === null) {
    return (
      <PageShell title={title}>
        <p className="pg-empty">Intră în cont (din colțul din dreapta sus) ca să vezi această pagină.</p>
      </PageShell>
    );
  }
  if (need === "admin" && me.role !== "admin") {
    return (
      <PageShell title={title}>
        <p className="pg-empty" role="alert">Doar administratorii au acces.</p>
      </PageShell>
    );
  }
  if (need === "owner" && me.ownsPlaces === 0) {
    return (
      <PageShell title={title}>
        <p className="pg-empty">Nu ești proprietarul niciunui loc încă. Poți cere revendicarea unui loc din panoul lui, pe hartă.</p>
      </PageShell>
    );
  }
  return <>{children(me)}</>;
}

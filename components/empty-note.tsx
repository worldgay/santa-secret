export function EmptyNote({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="rounded-2xl bg-card p-6 text-center ring-1 ring-border">
      <p className="text-4xl" aria-hidden>{icon}</p>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

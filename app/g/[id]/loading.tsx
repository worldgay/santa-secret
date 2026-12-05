// Tab switches render on the server; keep the header and tabs and sketch the cards meanwhile.
export default function Loading() {
  return (
    <div aria-busy className="space-y-4">
      {["h-32", "h-48"].map((h) => (
        <div key={h} className={`${h} rounded-xl bg-card ring-1 ring-foreground/10 motion-safe:animate-pulse`} />
      ))}
    </div>
  );
}

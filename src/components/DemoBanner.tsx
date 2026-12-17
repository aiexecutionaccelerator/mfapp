export default function DemoBanner() {
  return (
    // A landmark, so screen readers file it with the page's regions.
    <aside
      aria-label="Demo mode"
      className="print-hide py-2"
    >
      <p className="eyebrow text-gold-300 tracking-[0.05em]">
        Demo · Saved on this device
      </p>
    </aside>
  );
}

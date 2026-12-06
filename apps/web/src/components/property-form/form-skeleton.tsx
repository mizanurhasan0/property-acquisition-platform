import "./property-form.css";

/** Server-renderable placeholder shown while the form hydrates (and while query params are read). */
export function FormSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" role="status">
      <span className="sr-only">{label}</span>
      <div className="hb-skeleton mb-3 h-4 w-40 rounded-full" />
      <div className="hb-skeleton mb-10 h-2 w-full rounded-full" />
      <div className="hb-skeleton mb-3 h-10 w-3/4 rounded-xl" />
      <div className="hb-skeleton mb-9 h-4 w-2/3 rounded-full" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="hb-skeleton h-56 rounded-2xl sm:h-64" />
        ))}
      </div>
    </div>
  );
}

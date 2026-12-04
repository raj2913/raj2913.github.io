// Marks an empty part of a section's layout where the 3D objects may settle (desktop only).
export function Orbit({ className }: { className: string }) {
  return <div data-orbit aria-hidden className={`pointer-events-none absolute hidden lg:block ${className}`} />;
}

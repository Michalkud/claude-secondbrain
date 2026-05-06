export function InterestPills({ interests }: { interests: string[] }) {
  if (!interests?.length) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {interests.map((interest) => (
        <span
          key={interest}
          className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-accent"
        >
          {interest}
        </span>
      ))}
    </div>
  );
}

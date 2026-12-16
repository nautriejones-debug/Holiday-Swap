// A neighbor's public identity: first name, city, verified badge. Nothing else is ever shown.
export default function ProfileCard({
  firstName,
  city,
  verified,
  memberSince,
}: {
  firstName: string;
  city: string;
  verified: boolean;
  memberSince?: string;
}) {
  const name = firstName || "Neighbor";
  return (
    <div className="flex items-center gap-4 rounded-3xl bg-night p-5 text-white">
      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gold font-display text-3xl font-bold text-night" aria-hidden="true">
        {name.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0">
        <p className="truncate font-display text-2xl font-semibold">{name}</p>
        {city && <p className="text-white/80">{city}</p>}
        <p className="mt-1 flex flex-wrap gap-x-3 text-sm">
          {verified && <span className="font-bold text-gold">✓ Verified neighbor</span>}
          {memberSince && (
            <span className="text-white/70">
              Joined {new Date(memberSince).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
            </span>
          )}
        </p>
      </div>
    </div>
  );
}

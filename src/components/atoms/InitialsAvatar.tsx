export function InitialsAvatar({ name }: { name?: string | null }) {
  const initials = (name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div
      className="size-9 shrink-0 rounded flex items-center justify-center font-mono font-bold text-xs border"
      style={{
        backgroundColor: 'var(--brand-tint)',
        color: 'var(--brand-tint-text)',
        borderColor: 'var(--brand-primary)',
      }}
      title={name || undefined}
    >
      {initials}
    </div>
  );
}

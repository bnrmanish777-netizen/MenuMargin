export default function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  variant = 'purple',
}) {
  const variants = {
    purple: {
      border: 'hover:border-[#8B5CF6]/40',
      badgeBg: 'bg-[#8B5CF6]/15',
      badgeText: 'text-[#8B5CF6]',
      badgeBorder: 'border-[#8B5CF6]/25',
      accentGlow: 'group-hover:text-[#8B5CF6]',
    },
    green: {
      border: 'hover:border-[#22C55E]/40',
      badgeBg: 'bg-[#22C55E]/15',
      badgeText: 'text-[#22C55E]',
      badgeBorder: 'border-[#22C55E]/25',
      accentGlow: 'group-hover:text-[#22C55E]',
    },
    blue: {
      border: 'hover:border-sky-500/40',
      badgeBg: 'bg-sky-500/15',
      badgeText: 'text-sky-400',
      badgeBorder: 'border-sky-500/25',
      accentGlow: 'group-hover:text-sky-400',
    },
    amber: {
      border: 'hover:border-amber-500/40',
      badgeBg: 'bg-amber-500/15',
      badgeText: 'text-amber-400',
      badgeBorder: 'border-amber-500/25',
      accentGlow: 'group-hover:text-amber-400',
    },
  };

  const style = variants[variant] || variants.purple;

  return (
    <div
      className={`group relative flex flex-col justify-between p-6 rounded-2xl bg-[#151D30] border border-slate-800/80 shadow-sm transition-all duration-200 ${style.border}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {label}
          </p>
          <div className="flex items-baseline gap-2 pt-1">
            <span className="text-3xl font-extrabold text-white tracking-tight">
              {value}
            </span>
          </div>
        </div>

        <div
          className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center border ${style.badgeBg} ${style.badgeText} ${style.badgeBorder} transition-transform duration-200 group-hover:scale-105`}
        >
          <Icon size={22} />
        </div>
      </div>

      {subtext && (
        <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
          <span>{subtext}</span>
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-slate-600 group-hover:bg-[#8B5CF6] transition-colors" />
        </div>
      )}
    </div>
  );
}

export default function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  variant = 'purple',
}) {
  const variants = {
    purple: {
      border: 'hover:border-[#496B50]/40',
      badgeBg: 'bg-[#314C3B]/15',
      badgeText: 'text-[#496B50]',
      badgeBorder: 'border-[#496B50]/25',
      accentGlow: 'group-hover:text-[#496B50]',
    },
    green: {
      border: 'hover:border-[#8AA184]/40',
      badgeBg: 'bg-[#6E8A68]/15',
      badgeText: 'text-[#66835F]',
      badgeBorder: 'border-[#8AA184]/25',
      accentGlow: 'group-hover:text-[#66835F]',
    },
    blue: {
      border: 'hover:border-sky-500/40',
      badgeBg: 'bg-[#F0F1EB]',
      badgeText: 'text-[#64796B]',
      badgeBorder: 'border-[#DCE1D7]',
      accentGlow: 'group-hover:text-[#64796B]',
    },
    amber: {
      border: 'hover:border-amber-500/40',
      badgeBg: 'bg-[#F7EEE4]',
      badgeText: 'text-[#B77948]',
      badgeBorder: 'border-amber-500/25',
      accentGlow: 'group-hover:text-[#B77948]',
    },
  };

  const style = variants[variant] || variants.purple;

  return (
    <div
      className={`group relative flex flex-col justify-between p-6 rounded-xl bg-[#FFFEFA] border border-[#E5E2D9] shadow-sm transition-all duration-200 ${style.border}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-[0.09em] text-[#788278]">
            {label}
          </p>
          <div className="flex items-baseline gap-2 pt-1">
            <span className="text-3xl font-semibold text-white tracking-tight">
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
        <div className="mt-4 pt-3 border-t border-[#E9E6DE] flex items-center justify-between text-xs text-[#788278]">
          <span>{subtext}</span>
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#B8BDB1] group-hover:bg-[#314C3B] transition-colors" />
        </div>
      )}
    </div>
  );
}

export default function SectionCard({
  title,
  subtitle,
  icon: Icon,
  badge,
  action,
  children,
  className = '',
}) {
  return (
    <div
      className={`rounded-xl bg-[#FFFEFA] border border-[#E4E1D7] shadow-sm overflow-hidden ${className}`}
    >
      {(title || action) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-6 py-4 border-b border-[#E5E2D9] bg-[#FBFAF6]">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="w-8 h-8 rounded-lg bg-[#314C3B]/15 border border-[#496B50]/30 flex items-center justify-center text-[#496B50]">
                <Icon size={16} />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white tracking-tight">
                  {title}
                </h3>
                {badge && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EEECE4] text-[#526257] border border-[#E4E1D7]">
                    {badge}
                  </span>
                )}
              </div>
              {subtitle && (
                <p className="text-xs text-[#788278] mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>

          {action && <div className="flex items-center gap-2">{action}</div>}
        </div>
      )}

      <div className="p-6">{children}</div>
    </div>
  );
}


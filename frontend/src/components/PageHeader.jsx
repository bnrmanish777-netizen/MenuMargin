export default function PageHeader({
  title,
  description,
  badge,
  children,
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#26382D] tracking-tight">
            {title}
          </h2>
          {badge && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#314C3B]/15 text-[#496B50] border border-[#496B50]/30">
              {badge}
            </span>
          )}
        </div>
        {description && (
          <p className="text-sm text-[#788278] max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {children && (
        <div className="flex items-center gap-3 flex-wrap">
          {children}
        </div>
      )}
    </div>
  );
}


export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionText,
  onAction,
  secondaryActionText,
  onSecondaryAction,
  stepHint,
}) {
  return (
    <div className="flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-2xl bg-[#151D30] border border-slate-800/80 shadow-sm space-y-4">
      {Icon && (
        <div className="w-16 h-16 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center text-[#8B5CF6] shadow-inner">
          <Icon size={28} />
        </div>
      )}

      <div className="space-y-1.5 max-w-md">
        <h3 className="text-lg font-bold text-white tracking-tight">
          {title}
        </h3>
        {description && (
          <p className="text-sm text-slate-400 leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {(actionText || secondaryActionText) && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {actionText && onAction && (
            <button
              onClick={onAction}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold shadow-md shadow-[#8B5CF6]/25 transition-all duration-200 cursor-pointer"
            >
              {actionText}
            </button>
          )}

          {secondaryActionText && onSecondaryAction && (
            <button
              onClick={onSecondaryAction}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/80 text-sm font-medium transition-all duration-200 cursor-pointer"
            >
              {secondaryActionText}
            </button>
          )}
        </div>
      )}

      {stepHint && (
        <div className="pt-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-800/60 text-slate-400 border border-slate-700/50">
            {stepHint}
          </span>
        </div>
      )}
    </div>
  );
}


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
    <div className="flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-2xl bg-white border border-[#E4E1D7] shadow-sm space-y-4">
      {Icon && (
        <div className="w-16 h-16 rounded-2xl bg-[#314C3B]/15 border border-[#496B50]/30 flex items-center justify-center text-[#496B50] shadow-inner">
          <Icon size={28} />
        </div>
      )}

      <div className="space-y-1.5 max-w-md">
        <h3 className="text-lg font-bold text-white tracking-tight">
          {title}
        </h3>
        {description && (
          <p className="text-sm text-[#788278] leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {(actionText || secondaryActionText) && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {actionText && onAction && (
            <button
              onClick={onAction}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#314C3B] hover:bg-[#263B2F] text-white text-sm font-semibold shadow-md shadow-[#314C3B]/25 transition-all duration-200 cursor-pointer"
            >
              {actionText}
            </button>
          )}

          {secondaryActionText && onSecondaryAction && (
            <button
              onClick={onSecondaryAction}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EEECE4] hover:bg-[#E8E6DD] text-[#526257] border border-[#DEDCD2] text-sm font-medium transition-all duration-200 cursor-pointer"
            >
              {secondaryActionText}
            </button>
          )}
        </div>
      )}

      {stepHint && (
        <div className="pt-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#F4F2EC] text-[#788278] border border-[#E4E1D7]">
            {stepHint}
          </span>
        </div>
      )}
    </div>
  );
}


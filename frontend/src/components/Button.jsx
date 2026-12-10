export default function Button({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  disabled = false,
  className = '',
  type = 'button',
}) {
  const base =
    'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed';

  const sizes = {
    sm: 'text-xs px-3 py-1.5 gap-1.5',
    md: 'text-sm px-4 py-2.5 gap-2',
    lg: 'text-base px-6 py-3 gap-2.5 font-semibold',
  };

  const variants = {
    primary:
      'bg-[#314C3B] hover:bg-[#263B2F] text-white active:translate-y-px',
    secondary:
      'bg-[#EEECE4] hover:bg-[#E8E6DD] text-[#34483B] border border-[#DEDCD2] active:translate-y-px',
    outline:
      'bg-transparent hover:bg-[#F4F2EC] text-[#526257] border border-[#DEDCD2] hover:text-[#26382D]',
    ghost:
      'bg-transparent hover:bg-[#F4F2EC] text-[#788278] hover:text-[#26382D]',
    success:
      'bg-[#6E8A68] hover:bg-[#587451] text-white shadow-md shadow-[#66835F]/20 active:translate-y-px',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
    >
      {Icon && <Icon size={size === 'sm' ? 14 : size === 'lg' ? 18 : 16} />}
      {children}
    </button>
  );
}


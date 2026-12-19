const VARIANT_CLASSES = {
  primary:
    'bg-[#0F766E] hover:bg-[#0D9488] text-white dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] dark:text-slate-950 shadow-sm',
  secondary:
    'bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800',
  danger:
    'bg-[#EF4444] hover:bg-red-600 text-white dark:bg-red-500 dark:hover:bg-red-600 shadow-sm',
  ghost:
    'bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
};

const SIZE_CLASSES = {
  md: 'min-h-[48px] px-5 py-2.5 text-sm',
  sm: 'min-h-[44px] px-4 py-2 text-sm',
  icon: 'min-h-[44px] min-w-[44px] p-2',
};

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  pill = false,
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  ...props
}) => {
  const isDisabled = disabled || loading;
  const radiusClass = pill ? 'rounded-full' : 'rounded-xl';

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#14B8A6] focus:ring-offset-2 dark:focus:ring-offset-[#0B1120] disabled:opacity-50 disabled:cursor-not-allowed ${radiusClass} ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading && (
        <svg
          className="animate-spin h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
          />
        </svg>
      )}
      {children}
    </button>
  );
};

export default Button;

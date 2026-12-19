const VARIANT_CLASSES = {
  neutral: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  primary: 'bg-teal-50 text-[#0F766E] dark:bg-teal-950/60 dark:text-[#14B8A6]',
  success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  sage: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  warning: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  amber: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  danger: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300',
  coral: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300',
};

const Badge = ({ children, variant = 'neutral', className = '', ...props }) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold leading-none ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};

export default Badge;

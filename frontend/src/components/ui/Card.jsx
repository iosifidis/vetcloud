const Card = ({ children, className = '', ...props }) => {
  return (
    <div
      className={`rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-4 md:p-6 shadow-sm ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;

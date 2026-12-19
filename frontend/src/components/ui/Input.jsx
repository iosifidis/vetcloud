import { useId } from 'react';

const Input = ({
  label,
  error,
  id,
  className = '',
  containerClassName = '',
  ...props
}) => {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-semibold text-slate-700 dark:text-slate-200"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={errorId}
        className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border transition-colors focus:outline-none focus:ring-2 ${
          error
            ? 'border-[#EF4444] focus:ring-[#EF4444]/40'
            : 'border-slate-200 dark:border-slate-700 focus:border-[#0F766E] dark:focus:border-[#14B8A6] focus:ring-[#0F766E]/25 dark:focus:ring-[#14B8A6]/25'
        } disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-[#EF4444] dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
};

export default Input;

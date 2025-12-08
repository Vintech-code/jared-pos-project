import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'tertiary' | 'success' | 'danger' | 'warning' | 'dark' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({ 
  variant = 'primary', 
  size = 'md', 
  className = '', 
  children, 
  isLoading,
  disabled,
  icon,
  ...props 
}) => {
  
  const baseStyles = "inline-flex items-center justify-center font-medium leading-5 transition-all focus:outline-none focus:ring-4 disabled:opacity-50 disabled:cursor-not-allowed box-border";
  
  const variants = {
    primary: "text-white bg-blue-600 border border-transparent hover:bg-blue-700 focus:ring-blue-500 shadow-sm",
    secondary: "text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:ring-slate-200 shadow-sm",
    tertiary: "text-slate-700 bg-slate-100 border border-transparent hover:bg-slate-200 hover:text-slate-900 focus:ring-slate-200 shadow-sm",
    success: "text-white bg-emerald-600 border border-transparent hover:bg-emerald-700 focus:ring-emerald-500 shadow-sm",
    danger: "text-white bg-red-600 border border-transparent hover:bg-red-700 focus:ring-red-500 shadow-sm",
    warning: "text-white bg-amber-500 border border-transparent hover:bg-amber-600 focus:ring-amber-500 shadow-sm",
    dark: "text-white bg-slate-800 border border-transparent hover:bg-slate-900 focus:ring-slate-500 shadow-sm",
    ghost: "text-slate-900 bg-transparent border border-transparent hover:bg-slate-100 focus:ring-slate-200"
  };

  const sizes = {
    sm: "text-xs px-3 py-2 rounded-lg gap-1.5",
    md: "text-sm px-4 py-2.5 rounded-xl gap-2",
    lg: "text-base px-5 py-3 rounded-xl gap-2.5"
  };

  const variantStyles = variants[variant];
  const sizeStyles = sizes[size];

  return (
    <button 
      className={`${baseStyles} ${variantStyles} ${sizeStyles} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      )}
      {!isLoading && icon && <span className="flex items-center">{icon}</span>}
      {children}
    </button>
  );
};

export default Button;

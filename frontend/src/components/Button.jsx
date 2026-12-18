const VARIANT_CLASSES = {
  primary:
    'text-white bg-[linear-gradient(135deg,#c4622d_0%,#8f3b16_100%)] hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#8f3b16]/40',
  secondary:
    'text-[#8f3b16] bg-[#c4622d]/10 border border-[#c4622d]/30 hover:bg-[#c4622d]/20 hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#8f3b16]/15',
};

const BASE_BUTTON_CLASSES =
  'w-full py-3 px-5 rounded-lg text-base font-medium cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none';

function Button({
  type = 'button',
  variant = 'primary',
  className = '',
  children,
  ...props
}) {
  const variantClasses = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
  const classes = `${BASE_BUTTON_CLASSES} ${variantClasses} ${className}`.trim();

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}

export default Button;

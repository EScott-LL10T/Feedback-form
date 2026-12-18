const BASE_CARD_CLASSES =
  'relative z-10 w-full mx-auto bg-white/95 backdrop-blur-md p-8 rounded-2xl shadow-2xl border border-white/20';

function Card({
  as: Component = 'div',
  maxWidth = 'max-w-[500px]',
  className = '',
  children,
  ...props
}) {
  const classes = `${BASE_CARD_CLASSES} ${maxWidth} ${className}`.trim();

  return (
    <Component className={classes} {...props}>
      {children}
    </Component>
  );
}

export default Card;

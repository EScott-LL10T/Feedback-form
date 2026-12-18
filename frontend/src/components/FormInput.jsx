const BASE_INPUT_CLASSES =
  'w-full p-3 border border-neutral-300/80 rounded-lg text-base bg-white/90 text-slate-800 transition focus:outline-none focus:border-[#c4622d] focus:ring-3 focus:ring-[#c4622d]/15';

const FILE_INPUT_CLASSES =
  'w-full p-2.5 border border-neutral-300/80 rounded-lg text-sm bg-white/90 text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-[#c4622d]/10 file:text-[#8f3b16] file:font-medium hover:file:bg-[#c4622d]/20 cursor-pointer';

function FormInput({
  id,
  label,
  type = 'text',
  as,
  className = '',
  ref,
  ...props
}) {
  const isTextarea = as === 'textarea' || type === 'textarea';
  const isFile = type === 'file';

  const classes = `${isFile ? FILE_INPUT_CLASSES : BASE_INPUT_CLASSES} ${className}`.trim();

  const field = isTextarea ? (
    <textarea id={id} ref={ref} className={classes} {...props} />
  ) : (
    <input id={id} ref={ref} type={type} className={classes} {...props} />
  );

  if (!label) {
    return field;
  }

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {field}
    </div>
  );
}

export default FormInput;

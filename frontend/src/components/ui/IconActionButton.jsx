import { Edit2, Trash2 } from 'lucide-react';
import { ICON_SIZE } from '../../constants/icons';

const VARIANTS = {
  edit: {
    icon: Edit2,
    className:
      'text-slate-400 hover:text-[#0d8a72] dark:hover:text-teal-400 hover:bg-slate-100 dark:hover:bg-slate-800',
  },
  delete: {
    icon: Trash2,
    className:
      'text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40',
  },
};

export const IconActionButton = ({
  variant = 'edit',
  onClick,
  title,
  ariaLabel,
  size = ICON_SIZE.sm,
  className = '',
  icon: CustomIcon,
  ...props
}) => {
  const preset = VARIANTS[variant] || VARIANTS.edit;
  const Icon = CustomIcon || preset.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={ariaLabel || title}
      className={`p-1.5 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center ${preset.className} ${className}`}
      {...props}
    >
      <Icon size={size} />
    </button>
  );
};

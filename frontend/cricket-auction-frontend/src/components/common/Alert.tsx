import { AlertCircle, CheckCircle, Info, XCircle } from 'lucide-react';

interface AlertProps {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  onClose?: () => void;
}

const Alert = ({ type, message, onClose }: AlertProps) => {
  const styles = {
    success: {
      bg: 'bg-emerald-50 border-emerald-200',
      text: 'text-emerald-800',
      icon: <CheckCircle className="text-emerald-500" size={20} />,
    },
    error: {
      bg: 'bg-red-50 border-red-200',
      text: 'text-red-800',
      icon: <XCircle className="text-red-500" size={20} />,
    },
    warning: {
      bg: 'bg-amber-50 border-amber-200',
      text: 'text-amber-800',
      icon: <AlertCircle className="text-amber-500" size={20} />,
    },
    info: {
      bg: 'bg-blue-50 border-blue-200',
      text: 'text-blue-800',
      icon: <Info className="text-blue-500" size={20} />,
    },
  };

  return (
    <div className={`flex items-center gap-3 p-4 rounded-xl border ${styles[type].bg}`}>
      {styles[type].icon}
      <p className={`flex-1 text-sm font-medium ${styles[type].text}`}>{message}</p>
      {onClose && (
        <button
          onClick={onClose}
          className="p-1 rounded-full hover:bg-white/50 transition-colors"
        >
          <XCircle size={18} className="text-slate-400" />
        </button>
      )}
    </div>
  );
};

export default Alert;

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

const Card = ({ children, className = '', hover = false, onClick }: CardProps) => {
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-2xl shadow-sm border border-slate-200
        ${hover ? 'hover:shadow-lg hover:border-slate-300 cursor-pointer transition-all duration-200' : ''}
        ${className}`}
    >
      {children}
    </div>
  );
};

export default Card;

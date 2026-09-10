import { Link } from 'react-router-dom';
import { splitGenieContent, getRouteLabel } from '@/components/feature/genie/genieService';

interface MessageContentProps {
  content: string;
  linkClass?: string;
}

const MessageContent = ({ content, linkClass }: MessageContentProps) => {
  const defaultLinkClass = 'text-[#009ab8] font-bold underline underline-offset-2 hover:text-[#007a94] transition-colors';
  return (
    <>
      {splitGenieContent(content).map((part, idx) =>
        part.type === 'link' ? (
          <Link key={idx} to={part.value} className={linkClass ?? defaultLinkClass}>
            {getRouteLabel(part.value)}
          </Link>
        ) : part.bold ? (
          <strong key={idx} className="font-bold">{part.value}</strong>
        ) : (
          <span key={idx}>{part.value}</span>
        )
      )}
    </>
  );
};

export default MessageContent;

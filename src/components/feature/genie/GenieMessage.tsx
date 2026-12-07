import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getRouteLabel, splitGenieContent, type GenieChatMessage } from './genieService';

const GENIE_IMAGE_SRC = `${import.meta.env.BASE_URL}genie.webp`;

interface GenieMessageProps {
  message: GenieChatMessage;
}

const GenieMessage = ({ message }: GenieMessageProps) => {
  const { t } = useTranslation();
  const isUser = message.role === 'user';
  const isCareTeam = message.role === 'admin';

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] bg-gray-900 text-white text-[14px] leading-5 px-4 py-2.5 rounded-2xl rounded-br-sm whitespace-pre-wrap break-words">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start gap-2">
      <div className={`w-6 h-6 rounded-full overflow-hidden flex-shrink-0 mt-0.5 ${
        isCareTeam ? 'bg-gray-900 text-white flex items-center justify-center text-[10px] font-black' : 'border border-[#00cfff]'
      }`}>
        {isCareTeam ? 'CT' : (
          <img
            src={GENIE_IMAGE_SRC}
            alt=""
            className="w-full h-full object-cover"
          />
        )}
      </div>
      <div className="max-w-[85%]">
        {isCareTeam && <p className="text-[11px] font-black text-gray-600 mb-1 ml-1">Care Team</p>}
        <div className={`text-gray-900 text-[14px] leading-5 px-4 py-2.5 rounded-2xl rounded-bl-sm shadow-sm whitespace-pre-wrap break-words ${
          isCareTeam ? 'bg-amber-50 border border-amber-200' : 'bg-white border border-gray-100'
        }`}>
          {splitGenieContent(message.content).map((part, idx) =>
            part.type === 'link' ? (
              <Link
                key={idx}
                to={part.value}
                className="text-[#009ab8] font-bold underline underline-offset-2 hover:text-[#007a94] transition-colors"
              >
                {getRouteLabel(part.value)}
              </Link>
            ) : part.bold ? (
              <strong key={idx} className="font-bold">{part.value}</strong>
            ) : (
              <span key={idx}>{part.value}</span>
            )
          )}
        </div>
        {/* {!isCareTeam && <p className="text-13px text-gray-400 mt-1 ml-1">{t('genie.messageDisclaimer')}</p>} */}
      </div>
    </div>
  );
};

export default GenieMessage;

import { Link } from 'react-router-dom';
import { MessageSquare, ArrowRight } from 'lucide-react';

const ClientMessages = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-8 text-center max-w-md">
        <span className="w-16 h-16 rounded-2xl bg-[#00cfff]/10 flex items-center justify-center mx-auto mb-4">
          <MessageSquare className="w-8 h-8 text-[#009ab8]" />
        </span>
        <h1 className="text-lg font-black text-gray-900 mb-2">Messages</h1>
        <p className="text-sm text-gray-500 mb-6">
          Your conversations with the Genie are managed through Ask the Genie.
        </p>
        <Link
          to="/client/genie"
          className="inline-flex items-center gap-2 bg-[#00cfff] text-black text-sm font-black px-5 py-3 rounded-lg hover:bg-[#00b8e6] transition-colors"
        >
          Open Ask the Genie
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};

export default ClientMessages;

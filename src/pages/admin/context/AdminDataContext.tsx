import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import {
  loadAdminJourneyData,
  loadAdminClientDirectory,
  loadAdminConversations,
  type AdminJourneyData,
  type AdminDirectoryData,
  type AdminConversationRow,
} from '@/lib/admin-journey-actions';
import {
  fetchAdminCallbackRequests,
  type AdminCallbackRequestRow,
} from '@/lib/admin-requests';

export interface AdminDataContextValue {
  journey: {
    data: AdminJourneyData | null;
    loading: boolean;
    refreshing: boolean;
    refetch: (isRefresh?: boolean) => Promise<void>;
  };
  clients: {
    data: AdminDirectoryData | null;
    loading: boolean;
    refreshing: boolean;
    refetch: (isRefresh?: boolean) => Promise<void>;
  };
  callbacks: {
    data: AdminCallbackRequestRow[] | null;
    error: string | null;
    loading: boolean;
    refreshing: boolean;
    refetch: (isRefresh?: boolean) => Promise<void>;
  };
  conversations: {
    data: AdminConversationRow[] | null;
    error: string | null;
    loading: boolean;
    refreshing: boolean;
    refetch: (isRefresh?: boolean) => Promise<void>;
  };
}

const AdminDataContext = createContext<AdminDataContextValue | undefined>(undefined);
const DATA_FRESHNESS_MS = 30_000;

/**
 * Shared data cache provider for all Admin Portal pages.
 *
 * Placed in `AdminLayout` to span the entire admin session. Retains loaded
 * datasets in memory across navigation, eliminating the loading screens that
 * previously appeared whenever switching between Admin tabs.
 */
export function AdminDataProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();

  // ── Journey data ──────────────────────────────────────────────────────────
  const [journeyData, setJourneyData] = useState<AdminJourneyData | null>(null);
  const [journeyLoading, setJourneyLoading] = useState(true);
  const [journeyRefreshing, setJourneyRefreshing] = useState(false);
  const journeyLoadedRef = useRef(false);
  const journeyFetchedAtRef = useRef(0);
  const journeyRequestRef = useRef<Promise<void> | null>(null);

  const refetchJourney = useCallback((isRefresh = false) => {
    const startRequest = () => {
      if (journeyRequestRef.current) return journeyRequestRef.current;
      if (
        !isRefresh &&
        journeyLoadedRef.current &&
        Date.now() - journeyFetchedAtRef.current < DATA_FRESHNESS_MS
      ) {
        return Promise.resolve();
      }

      if (isRefresh && journeyLoadedRef.current) {
        setJourneyRefreshing(true);
      } else if (!journeyLoadedRef.current) {
        setJourneyLoading(true);
      } else {
        setJourneyRefreshing(true);
      }

      const request = (async () => {
        try {
          const res = await loadAdminJourneyData();
          setJourneyData(res);
          journeyLoadedRef.current = true;
          journeyFetchedAtRef.current = Date.now();
        } finally {
          setJourneyLoading(false);
          setJourneyRefreshing(false);
          journeyRequestRef.current = null;
        }
      })();
      journeyRequestRef.current = request;
      return request;
    };

    if (journeyRequestRef.current) {
      if (!isRefresh) return journeyRequestRef.current;
      return journeyRequestRef.current.then(startRequest, startRequest);
    }

    return startRequest();
  }, []);

  // ── Clients directory ─────────────────────────────────────────────────────
  const [clientsData, setClientsData] = useState<AdminDirectoryData | null>(null);
  const [clientsLoading, setClientsLoading] = useState(true);
  const [clientsRefreshing, setClientsRefreshing] = useState(false);
  const clientsLoadedRef = useRef(false);
  const clientsFetchedAtRef = useRef(0);
  const clientsRequestRef = useRef<Promise<void> | null>(null);

  const refetchClients = useCallback((isRefresh = false) => {
    if (clientsRequestRef.current) return clientsRequestRef.current;
    if (
      !isRefresh &&
      clientsLoadedRef.current &&
      Date.now() - clientsFetchedAtRef.current < DATA_FRESHNESS_MS
    ) {
      return Promise.resolve();
    }

    if (isRefresh && clientsLoadedRef.current) {
      setClientsRefreshing(true);
    } else if (!clientsLoadedRef.current) {
      setClientsLoading(true);
    } else {
      setClientsRefreshing(true);
    }

    const request = (async () => {
      try {
        const res = await loadAdminClientDirectory();
        setClientsData(res);
        clientsLoadedRef.current = true;
        clientsFetchedAtRef.current = Date.now();
      } finally {
        setClientsLoading(false);
        setClientsRefreshing(false);
        clientsRequestRef.current = null;
      }
    })();
    clientsRequestRef.current = request;
    return request;
  }, []);

  // ── Callbacks ─────────────────────────────────────────────────────────────
  const [callbacksData, setCallbacksData] = useState<AdminCallbackRequestRow[] | null>(null);
  const [callbacksError, setCallbacksError] = useState<string | null>(null);
  const [callbacksLoading, setCallbacksLoading] = useState(true);
  const [callbacksRefreshing, setCallbacksRefreshing] = useState(false);
  const callbacksLoadedRef = useRef(false);
  const callbacksFetchedAtRef = useRef(0);
  const callbacksRequestRef = useRef<Promise<void> | null>(null);

  const refetchCallbacks = useCallback((isRefresh = false) => {
    if (callbacksRequestRef.current) return callbacksRequestRef.current;
    if (
      !isRefresh &&
      callbacksLoadedRef.current &&
      Date.now() - callbacksFetchedAtRef.current < DATA_FRESHNESS_MS
    ) {
      return Promise.resolve();
    }

    if (isRefresh && callbacksLoadedRef.current) {
      setCallbacksRefreshing(true);
    } else if (!callbacksLoadedRef.current) {
      setCallbacksLoading(true);
    } else {
      setCallbacksRefreshing(true);
    }

    const request = (async () => {
      try {
        const res = await fetchAdminCallbackRequests({
          status: ['open', 'in_progress', 'completed'],
        });
        setCallbacksData(res.rows);
        setCallbacksError(res.error);
        callbacksLoadedRef.current = true;
        callbacksFetchedAtRef.current = Date.now();
      } finally {
        setCallbacksLoading(false);
        setCallbacksRefreshing(false);
        callbacksRequestRef.current = null;
      }
    })();
    callbacksRequestRef.current = request;
    return request;
  }, []);

  // ── Conversations ─────────────────────────────────────────────────────────
  const [conversationsData, setConversationsData] = useState<AdminConversationRow[] | null>(null);
  const [conversationsError, setConversationsError] = useState<string | null>(null);
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [conversationsRefreshing, setConversationsRefreshing] = useState(false);
  const conversationsLoadedRef = useRef(false);
  const conversationsFetchedAtRef = useRef(0);
  const conversationsRequestRef = useRef<Promise<void> | null>(null);

  const refetchConversations = useCallback((isRefresh = false) => {
    if (conversationsRequestRef.current) return conversationsRequestRef.current;
    if (
      !isRefresh &&
      conversationsLoadedRef.current &&
      Date.now() - conversationsFetchedAtRef.current < DATA_FRESHNESS_MS
    ) {
      return Promise.resolve();
    }

    if (isRefresh && conversationsLoadedRef.current) {
      setConversationsRefreshing(true);
    } else if (!conversationsLoadedRef.current) {
      setConversationsLoading(true);
    } else {
      setConversationsRefreshing(true);
    }

    const request = (async () => {
      try {
        const res = await loadAdminConversations();
        setConversationsData(res.rows);
        setConversationsError(res.error);
        conversationsLoadedRef.current = true;
        conversationsFetchedAtRef.current = Date.now();
      } finally {
        setConversationsLoading(false);
        setConversationsRefreshing(false);
        conversationsRequestRef.current = null;
      }
    })();
    conversationsRequestRef.current = request;
    return request;
  }, []);

  // Load only what the current screen needs, then revalidate it after it becomes stale.
  useEffect(() => {
    if (pathname === '/admin/dashboard') {
      void refetchClients();
      void refetchConversations();
    } else if (pathname === '/admin/clients') {
      void refetchClients();
    } else if (pathname.startsWith('/admin/clients/')) {
      void refetchClients();
      void refetchJourney();
    } else if (pathname === '/admin/meetings') {
      void refetchJourney();
    } else if (pathname === '/admin/journey' || pathname.startsWith('/admin/journey/')) {
      void refetchJourney();
    } else if (pathname === '/admin/callbacks') {
      void refetchCallbacks();
    } else if (pathname === '/admin/conversations' || pathname === '/admin/escalations') {
      void refetchConversations();
    }
  }, [pathname, refetchClients, refetchJourney, refetchCallbacks, refetchConversations]);

  const value: AdminDataContextValue = {
    journey: {
      data: journeyData,
      loading: journeyLoading,
      refreshing: journeyRefreshing,
      refetch: refetchJourney,
    },
    clients: {
      data: clientsData,
      loading: clientsLoading,
      refreshing: clientsRefreshing,
      refetch: refetchClients,
    },
    callbacks: {
      data: callbacksData,
      error: callbacksError,
      loading: callbacksLoading,
      refreshing: callbacksRefreshing,
      refetch: refetchCallbacks,
    },
    conversations: {
      data: conversationsData,
      error: conversationsError,
      loading: conversationsLoading,
      refreshing: conversationsRefreshing,
      refetch: refetchConversations,
    },
  };

  return (
    <AdminDataContext.Provider value={value}>
      {children}
    </AdminDataContext.Provider>
  );
}

// The provider and its consumer share one private context instance.
// eslint-disable-next-line react-refresh/only-export-components
export function useAdminData(): AdminDataContextValue {
  const ctx = useContext(AdminDataContext);
  if (!ctx) {
    throw new Error('useAdminData must be used inside <AdminDataProvider>');
  }
  return ctx;
}

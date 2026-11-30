import {useCallback, useEffect, useState} from 'react';

export type VisitNoteStatus = 'Terjadwal' | 'Proses' | 'Selesai';

export interface VisitNote {
  id: string;
  storeId: string;
  storeName: string;
  author: string;
  status: VisitNoteStatus;
  note: string;
  targetDate: string;
  createdAt: string;
}

const LOCAL_NOTES_KEY = 'azko_area7_visit_notes_v1';

const INITIAL_LOCAL_NOTES: VisitNote[] = [
  {
    id: 'vn-init-a369',
    storeId: 'A369',
    storeName: 'Living Plaza Cinere',
    author: 'Area Manager Area 7',
    status: 'Proses',
    note: 'Evaluasi display promo weekend & coaching Advisor untuk kenaikan UPT.',
    targetDate: '2026-11-30',
    createdAt: '2026-11-28T09:30:00.000Z',
  },
  {
    id: 'vn-init-a459',
    storeId: 'A459',
    storeName: 'Gandaria City',
    author: 'Area Manager Area 7',
    status: 'Terjadwal',
    note: 'Cek kesesuaian stok SLOC 1000 & percepatan clearance batch Discontinue.',
    targetDate: '2026-12-01',
    createdAt: '2026-11-28T10:15:00.000Z',
  },
];

export function useVisitNotes(
  authenticated: boolean,
  staticMode: boolean,
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
) {
  const [notes, setNotes] = useState<VisitNote[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_NOTES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as VisitNote[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_LOCAL_NOTES;
  });
  const [loading, setLoading] = useState(false);

  const persistLocal = (next: VisitNote[]) => {
    try {
      localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const refreshNotes = useCallback(async () => {
    if (!authenticated) return;
    if (staticMode) return;
    setLoading(true);
    try {
      const res = await authFetch('/api/notes');
      if (res.ok) {
        const data = (await res.json()) as {ok: boolean; items?: VisitNote[]};
        if (data.ok && Array.isArray(data.items)) {
          setNotes(data.items);
          persistLocal(data.items);
        }
      }
    } catch {
      // keep local cache on error
    } finally {
      setLoading(false);
    }
  }, [authFetch, authenticated, staticMode]);

  useEffect(() => {
    if (authenticated) {
      void refreshNotes();
    }
  }, [authenticated, refreshNotes]);

  const addNote = useCallback(
    async (payload: {
      storeId: string;
      storeName: string;
      note: string;
      status?: VisitNoteStatus;
      targetDate?: string;
      author?: string;
    }): Promise<boolean> => {
      const cleanNote = payload.note.trim();
      if (!cleanNote) return false;
      const status: VisitNoteStatus = payload.status || 'Terjadwal';
      const targetDate = payload.targetDate || new Date().toISOString().slice(0, 10);

      if (!staticMode) {
        try {
          const res = await authFetch('/api/notes', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              storeId: payload.storeId,
              storeName: payload.storeName,
              note: cleanNote,
              status,
              targetDate,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as {ok: boolean; item?: VisitNote};
            if (data.ok && data.item) {
              setNotes((prev) => {
                const next = [data.item!, ...prev];
                persistLocal(next);
                return next;
              });
              return true;
            }
          }
          return false;
        } catch {
          // fall through to local save if network unavailable
        }
      }

      const created: VisitNote = {
        id: `vn-local-${Date.now()}`,
        storeId: payload.storeId,
        storeName: payload.storeName,
        author: payload.author || 'AZKO Area 7',
        status,
        note: cleanNote,
        targetDate,
        createdAt: new Date().toISOString(),
      };
      setNotes((prev) => {
        const next = [created, ...prev];
        persistLocal(next);
        return next;
      });
      return true;
    },
    [authFetch, staticMode],
  );

  const updateNoteStatus = useCallback(
    async (id: string, status: VisitNoteStatus) => {
      setNotes((prev) => {
        const next = prev.map((n) => (n.id === id ? {...n, status} : n));
        persistLocal(next);
        return next;
      });
      if (!staticMode) {
        try {
          await authFetch(`/api/notes/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({status}),
          });
        } catch {
          // ignore transient errors
        }
      }
    },
    [authFetch, staticMode],
  );

  const deleteNote = useCallback(
    async (id: string) => {
      setNotes((prev) => {
        const next = prev.filter((n) => n.id !== id);
        persistLocal(next);
        return next;
      });
      if (!staticMode) {
        try {
          await authFetch(`/api/notes/${encodeURIComponent(id)}`, {
            method: 'DELETE',
          });
        } catch {
          // ignore transient errors
        }
      }
    },
    [authFetch, staticMode],
  );

  return {
    notes,
    loading,
    refreshNotes,
    addNote,
    updateNoteStatus,
    deleteNote,
  };
}

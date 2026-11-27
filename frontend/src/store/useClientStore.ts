import { create } from 'zustand';
import { Client } from '@/types';
import { clientApi } from '@/services/api';

interface ClientState {
  clients: Client[];
  total: number;
  page: number;
  pages: number;
  search: string;
  ordering: string;
  isLoading: boolean;
  error: string | null;

  setSearch: (search: string) => void;
  setOrdering: (ordering: string) => void;
  setPage: (page: number) => void;
  fetchClients: () => Promise<void>;
  createClient: (data: any) => Promise<Client>;
  updateClient: (id: string, data: any) => Promise<Client>;
  deleteClient: (id: string) => Promise<void>;
  clearError: () => void;
}

export const useClientStore = create<ClientState>((set, get) => ({
  clients: [],
  total: 0,
  page: 1,
  pages: 1,
  search: '',
  ordering: '-created_at',
  isLoading: false,
  error: null,

  setSearch: (search) => set({ search, page: 1 }),
  setOrdering: (ordering) => set({ ordering, page: 1 }),
  setPage: (page) => set({ page }),

  fetchClients: async () => {
    const { search, ordering, page } = get();
    try {
      set({ isLoading: true, error: null });
      const res = await clientApi.listClients({
        search: search.trim() || undefined,
        ordering,
        page,
        limit: 10,
      });
      set({
        clients: res.items,
        total: res.total,
        pages: res.pages,
        isLoading: false,
      });
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Mijozlarni yuklashda xatolik yuz berdi' });
    }
  },

  createClient: async (data) => {
    try {
      set({ isLoading: true, error: null });
      const client = await clientApi.createClient(data);
      await get().fetchClients();
      return client;
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Mijoz yaratishda xatolik' });
      throw err;
    }
  },

  updateClient: async (id, data) => {
    try {
      set({ isLoading: true, error: null });
      const updated = await clientApi.updateClient(id, data);
      await get().fetchClients();
      return updated;
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Mijozni yangilashda xatolik' });
      throw err;
    }
  },

  deleteClient: async (id) => {
    try {
      set({ isLoading: true, error: null });
      await clientApi.deleteClient(id);
      await get().fetchClients();
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Mijozni o‘chirishda xatolik' });
      throw err;
    }
  },

  clearError: () => set({ error: null }),
}));

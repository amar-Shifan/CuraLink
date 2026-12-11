import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client.js';

const clean = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== '' && v != null));

export const useAdminStats = () =>
  useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: async () => (await api.get('/admin/stats')).data.data,
  });

export const useAdminDoctors = (status) =>
  useQuery({
    queryKey: ['admin', 'doctors', status],
    queryFn: async () => (await api.get('/admin/doctors', { params: clean({ status }) })).data.data,
  });

export const useReviewDoctor = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action, reason }) =>
      (await api.patch(`/admin/doctors/${id}/${action}`, action === 'reject' ? { reason } : {})).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      qc.invalidateQueries({ queryKey: ['doctors'] });
    },
  });
};

export const useAdminUsers = (params) =>
  useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: async () => (await api.get('/admin/users', { params: clean(params) })).data,
    placeholderData: keepPreviousData,
  });

export const useToggleBlock = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, block }) => (await api.patch(`/admin/users/${id}/${block ? 'block' : 'unblock'}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
};

export const useAdminAppointments = (params) =>
  useQuery({
    queryKey: ['admin', 'appointments', params],
    queryFn: async () => (await api.get('/admin/appointments', { params: clean(params) })).data,
    placeholderData: keepPreviousData,
  });

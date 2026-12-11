import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client.js';

export const useMyAppointments = () =>
  useQuery({
    queryKey: ['me', 'appointments'],
    queryFn: async () => (await api.get('/appointments/me')).data.data, // { upcoming, past }
  });

/** One appointment plus the payment order info for the checkout page. */
export const useAppointment = (id) =>
  useQuery({
    queryKey: ['appointment', id],
    queryFn: async () => (await api.get(`/appointments/${id}`)).data.data, // { appointment, order }
    enabled: !!id,
  });

export const useCreateAppointment = () =>
  useMutation({
    mutationFn: async (values) => (await api.post('/appointments', values)).data.data,
  });

export const useVerifyPayment = (id) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await api.post(`/appointments/${id}/verify-payment`, body)).data,
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['appointment', id] });
      qc.invalidateQueries({ queryKey: ['me', 'appointments'] });
    },
  });
};

export const useCancelAppointment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id) => (await api.post(`/appointments/${id}/cancel`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me', 'appointments'] }),
  });
};

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client.js';

// ---- Public -------------------------------------------------------------------------

/** Removes empty values so they don't end up in the query string. */
const clean = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== '' && v != null));

export const useDoctors = (params) =>
  useQuery({
    queryKey: ['doctors', params],
    queryFn: async () => (await api.get('/doctors', { params: clean(params) })).data,
    placeholderData: keepPreviousData, // keep the old page visible while the next one loads
  });

export const useDoctor = (id) =>
  useQuery({
    queryKey: ['doctor', id],
    queryFn: async () => (await api.get(`/doctors/${id}`)).data.data,
    enabled: !!id,
  });

export const useDoctorSlots = (id, date) =>
  useQuery({
    queryKey: ['slots', id, date],
    queryFn: async () => (await api.get(`/doctors/${id}/slots`, { params: { date } })).data.data.slots,
    enabled: !!id && !!date,
    staleTime: 0, // slots change as people book
  });

// ---- Doctor (self) ------------------------------------------------------------------

export const useMyDoctorProfile = () =>
  useQuery({
    queryKey: ['me', 'doctorProfile'],
    queryFn: async () => (await api.get('/doctors/me/profile')).data.data,
  });

export const useUpdateDoctorProfile = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values) => (await api.put('/doctors/me/profile', values)).data,
    onSuccess: (res) => qc.setQueryData(['me', 'doctorProfile'], res.data),
  });
};

export const useUploadDocument = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, name }) => {
      const form = new FormData();
      form.append('file', file);
      if (name) form.append('name', name);
      return (await api.post('/doctors/me/documents', form)).data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me', 'doctorProfile'] }),
  });
};

export const useUpdateAvailability = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values) => (await api.put('/doctors/me/availability', values)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me', 'doctorProfile'] }),
  });
};

export const useDoctorAppointments = (params = {}) =>
  useQuery({
    queryKey: ['me', 'doctorAppointments', params],
    queryFn: async () => (await api.get('/doctors/me/appointments', { params: clean(params) })).data.data,
  });

export const useDoctorStats = () =>
  useQuery({
    queryKey: ['me', 'doctorStats'],
    queryFn: async () => (await api.get('/doctors/me/stats')).data.data,
  });

export const useCompleteAppointment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id) => (await api.patch(`/doctors/me/appointments/${id}/complete`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['me', 'doctorAppointments'] });
      qc.invalidateQueries({ queryKey: ['me', 'doctorStats'] });
    },
  });
};

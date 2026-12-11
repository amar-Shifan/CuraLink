import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client.js';

export const usePatientProfile = () =>
  useQuery({
    queryKey: ['me', 'patientProfile'],
    queryFn: async () => (await api.get('/patients/me/profile')).data.data,
  });

export const useUpdatePatientProfile = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values) => (await api.put('/patients/me/profile', values)).data,
    onSuccess: (res) => qc.setQueryData(['me', 'patientProfile'], res.data),
  });
};

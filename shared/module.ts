import { z } from 'zod';

export const toggleModuleInputSchema = z.object({ enabled: z.boolean() });
export type ToggleModuleInput = z.infer<typeof toggleModuleInputSchema>;

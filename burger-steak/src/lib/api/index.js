import { config } from '../config';
import { supabaseApi } from './supabase';
import { localApi } from './local';

/** Adaptador activo: Supabase si hay credenciales, localStorage en cualquier otro caso. */
export const api = config.dataMode === 'supabase' ? supabaseApi : localApi;

export { ApiError, errorMessage, uuid, nextStatus, orderFlow, TEST_ORDER_MARK, isTestOrder, awaitingPayment } from './shared';

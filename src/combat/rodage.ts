import { useEstAdmin } from '../retours/useEstAdmin';

// Le combat est en rodage (GornSoup, 2026-12-01) : l'onglet le dit à tout le monde sauf aux admins
// (document admins/{uid}). Ouvert avec `expo start` pour les essais (EXPO_PUBLIC_RODAGE=1 pour voir la page).
export function combatEnRodage(admin: boolean): boolean {
  return !admin && (!__DEV__ || process.env.EXPO_PUBLIC_RODAGE === '1');
}

export function useCombatEnRodage(): boolean {
  return combatEnRodage(useEstAdmin());
}

import { useContext } from 'react';
import { ConfigContext } from '../contexts/ConfigContextValue';

export function useConfig() {
  return useContext(ConfigContext);
}

import { createContext } from 'react';
import * as Icons from 'lucide-react';
import { useSiteConfig } from '@/hooks/useSiteConfig';

export const ConfigContext = createContext();

export function ConfigProvider({ children }) {
  const { config, isLoading, error } = useSiteConfig();


  if (error) {
    return <div>Error loading configuration</div>;
  }

  // Process the config to convert icon strings to actual icon components
  const processedConfig = {
    ...config,
    services: config.services.map(service => ({
      ...service,
      icon: Icons[service.icon]
    }))
  };

  return (
    <ConfigContext.Provider value={processedConfig}>
      {children}
    </ConfigContext.Provider>
  );
}
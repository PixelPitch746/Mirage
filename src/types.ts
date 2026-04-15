export interface Product {
  name: string;
  price: string;
  store: string;
  reason: string;
  link: string;
}

export interface DesignContext {
  style: string;
  budget: string;
  stores: string[];
  colorScheme: string;
}

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

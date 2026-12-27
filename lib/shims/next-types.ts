export type Metadata = {
  metadataBase?: URL;
  title?: string | { template: string; default: string };
  description?: string;
  openGraph?: Record<string, any>;
  [key: string]: any;
};

export type Viewport = {
  themeColor?: string;
  colorScheme?: string;
  [key: string]: any;
};

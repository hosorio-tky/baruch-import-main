// Tipos para la importación de propiedades desde CSV

export interface CSVPropertyRow {
  title: string;
  description: string;
  price: string;
  address: string;
  bedrooms: string;
  bathrooms: string;
  parking_spaces?: string;
  lot_area: string;
  built_area: string;
  Map_link?: string;
  is_private?: string; // TRUE/FALSE
  is_featured?: string; // TRUE/FALSE
  estimated_completion?: string;
  highlight?: string;
  main_image: string; // URL
  gallery?: string; // URLs separadas por comas
  category?: string; // Nombre o slug
  property_status?: string; // Nombre o slug
  location?: string; // Nombre o slug (opcional)
  amenities?: string; // Nombres o slugs separados por comas (opcional)
  [key: string]: string | undefined; // Para campos adicionales
}

export interface CSVUnitRow {
  housing_number: string;
  bedrooms: string;
  built_area: string;
  price: string;
  storage_room: string; // TRUE/FALSE
  garage: string; // TRUE/FALSE
  is_available: string; // TRUE/FALSE
  bathrooms: string;
  exterior_area: string;
  floor: string; // URL a PDF/archivo
  property_title?: string; // Para vincular con propiedad
  [key: string]: string | undefined;
}

export interface ImportOptions {
  dryRun: boolean;
  locale?: string;
  updateExisting: boolean;
  propertiesFile: string;
  unitsFile?: string; // CSV de unidades opcional
  verbose?: boolean;
}

export interface ImportResult {
  total: number;
  success: number;
  errors: Array<{
    row: number;
    property: string;
    error: string;
  }>;
  warnings: Array<{
    row: number;
    property: string;
    warning: string;
  }>;
  skipped: number;
}

export interface StrapiMedia {
  id: number;
  documentId?: string;
  url?: string;
}

export interface ResolvedRelations {
  category?: { id: number; documentId: string };
  property_status?: { id: number; documentId: string };
  location?: { id: number; documentId: string };
  amenities?: Array<{ id: number; documentId: string }>;
}

export interface PropertyToCreate {
  title: string;
  description: any[]; // Blocks format for Strapi (array of block objects)
  price: number;
  address: string;
  bedrooms: number;
  bathrooms: number;
  parking_spaces?: number;
  lot_area: number;
  built_area: number;
  Map_link?: string;
  is_private: boolean;
  is_featured: boolean;
  estimated_completion?: string;
  highlight?: string;
  main_image: number; // Media ID
  gallery?: number[]; // Media IDs
  category?: string; // Relation Document ID
  property_status?: string; // Relation Document ID
  location?: string; // Relation Document ID
  amenities?: string[]; // Relation Document IDs
  slug?: string;
  publishedAt?: string | null;
}

export interface UnitToCreate {
  housing_number: string;
  bedrooms: string;
  built_area: string;
  price: string;
  storage_room: boolean;
  garage: boolean;
  is_available: boolean;
  bathrooms: number;
  exterior_area: string;
  floor?: number; // Media ID
}


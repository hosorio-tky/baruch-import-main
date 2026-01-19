# Baruch Import - Script de Importación Masiva

Script independiente para importar propiedades masivamente desde CSV a Strapi.

## Instalación

```bash
npm install
```

## Configuración

1. Copia el archivo `.env.example` a `.env`:
   ```bash
   cp .env.example .env
   ```

2. Configura las variables de entorno en `.env`:
   ```env
   STRAPI_HOST=http://localhost:1337
   STRAPI_TOKEN=tu_token_aqui
   ```

## Uso

### Comandos Básicos

```bash
# Modo dry-run (solo validación, no importa)
npm run import -- --file data/properties-example.csv --dry-run

# Importación real
npm run import -- --file data/properties.csv

# Con unidades
npm run import -- --file data/properties.csv --units-file data/units.csv

# Especificar locale
npm run import -- --file data/properties.csv --locale es

# Actualizar propiedades existentes
npm run import -- --file data/properties.csv --update

# Modo verbose (muestra más información)
npm run import -- --file data/properties.csv --verbose
```

### Opciones Disponibles

- `--file <archivo>` - **Requerido**. Archivo CSV de propiedades
- `--units-file <archivo>` - Archivo CSV de unidades (opcional)
- `--locale <locale>` - Locale para importar (default: `en`)
- `--dry-run` - Solo validar, no importar nada
- `--update` - Actualizar propiedades existentes (por slug)
- `--verbose, -v` - Mostrar información detallada
- `--help, -h` - Mostrar ayuda

## Estructura del Proyecto

```
baruch-import/
├── src/              # Código fuente
├── data/             # CSVs de ejemplo
├── logs/             # Logs de importación (generados)
├── package.json
├── tsconfig.json
└── README.md
```

## Ejemplo Completo

```bash
# 1. Validar primero (dry-run)
npm run import -- --file data/properties.csv --dry-run --verbose

# 2. Si todo está bien, importar
npm run import -- --file data/properties.csv --units-file data/units.csv --locale en --update
```

## 🌍 Importación Multiidioma

El sistema soporta importación en múltiples idiomas:
- Inglés (`en`) - **Idioma principal (obligatorio primero)**
- Español (`es`)
- Francés (`fr`)
- Alemán (`de`)
- Polaco (`pl`)
- Sueco (`sv`)
- Neerlandés (`nl`)

**⚠️ IMPORTANTE:** Siempre debes importar primero la versión en inglés antes que cualquier traducción.

📖 **Ver [GUIA-MULTIIDIOMA.md](./GUIA-MULTIIDIOMA.md) para la guía completa de importación multiidioma.**

## Documentación Completa

- **`src/README.md`** - Documentación detallada sobre la estructura del CSV y todas las funcionalidades
- **`GUIA-MULTIIDIOMA.md`** - Guía completa para importar propiedades en múltiples idiomas

## Requisitos

- Node.js 18+ (para fetch nativo)
- Strapi corriendo y accesible
- Token de API de Strapi con permisos de escritura

### Permisos necesarios del token

El token de API debe tener los siguientes permisos en Strapi:

**Requeridos:**
- `propertie` (Properties): `create`, `update`, `read`
- `upload` (Upload): `upload` o `create`

**Opcionales (para crear automáticamente si no existen):**
- `category` (Categories): `create`, `read`
- `status` (Statuses): `create`, `read`
- `location` (Locations): `create`, `read`

**Nota:** Si no tienes permisos para crear categorías/status, créalos manualmente en Strapi antes de importar. El script mostrará warnings pero continuará funcionando.

## Troubleshooting

Si encuentras problemas, consulta `TROUBLESHOOTING.md` para soluciones comunes.


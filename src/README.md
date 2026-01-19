# Script de Importación Masiva de Propiedades

Este script permite importar propiedades masivamente desde archivos CSV a Strapi, incluyendo validación, manejo de relaciones, subida de imágenes y soporte para unidades.

## Instalación

Las dependencias necesarias ya están incluidas en el proyecto. Si necesitas instalarlas manualmente:

```bash
npm install
```

## Requisitos Previos

1. **Variables de entorno**: Asegúrate de tener configurado en tu archivo `.env`:
   ```env
   STRAPI_HOST=http://localhost:1337
   STRAPI_TOKEN=tu_token_aqui
   ```

2. **Strapi corriendo**: El backend de Strapi debe estar corriendo y accesible.

## Estructura del CSV de Propiedades

El CSV de propiedades debe tener las siguientes columnas:

### Columnas Requeridas

- `title` - Título de la propiedad
- `description` - Descripción (puede contener saltos de línea)
- `price` - Precio (número decimal)
- `address` - Dirección completa
- `bedrooms` - Número de habitaciones (entero)
- `bathrooms` - Número de baños (entero)
- `lot_area` - Área del lote (decimal)
- `built_area` - Área construida (decimal)
- `main_image` - URL de la imagen principal

### Columnas Opcionales

- `parking_spaces` - Espacios de estacionamiento (entero)
- `Map_link` - URL de Google Maps embed
- `is_private` - Boolean (TRUE/FALSE)
- `is_featured` - Boolean (TRUE/FALSE)
- `estimated_completion` - Fecha estimada (ej: "Q2 2028")
- `highlight` - Texto del badge destacado
- `gallery` - URLs de imágenes separadas por comas
- `category` - Nombre o slug de la categoría (se creará si no existe)
- `property_status` - Nombre del estado (se creará si no existe)
- `location` - Nombre o slug de la ubicación (se creará si no existe)
- `amenities` - Nombres de amenities separados por comas (opcional)

### Ejemplo de CSV

```csv
title,description,price,address,bedrooms,bathrooms,parking_spaces,lot_area,built_area,Map_link,is_private,is_featured,estimated_completion,highlight,main_image,gallery,category,property_status
Mi Propiedad,"Descripción con múltiples líneas
y párrafos.",500000,"Calle Principal 123, Ciudad",3,2,1,200,150,https://maps.google.com/...,FALSE,TRUE,Q2 2028,New,https://example.com/image.jpg,"https://example.com/img1.jpg,https://example.com/img2.jpg",Apartments,New Developments
```

## Estructura del CSV de Unidades

Si tu propiedad tiene unidades disponibles, puedes importarlas desde un CSV separado:

### Columnas Requeridas

- `housing_number` - Número/identificador de la vivienda
- `bedrooms` - Número de habitaciones (string)
- `built_area` - Área construida (string)
- `price` - Precio (string)
- `bathrooms` - Número de baños (entero)
- `exterior_area` - Área exterior (string)

### Columnas Opcionales

- `storage_room` - Boolean (TRUE/FALSE)
- `garage` - Boolean (TRUE/FALSE)
- `is_available` - Boolean (TRUE/FALSE)
- `floor` - URL a PDF/archivo del plano
- `property_title` - Título de la propiedad para vincular (requerido para vincular unidades)

### Ejemplo de CSV de Unidades

```csv
housing_number,bedrooms,built_area,price,storage_room,garage,is_available,bathrooms,exterior_area,floor,property_title
2-4-Bajo-C,3,124,441000,TRUE,TRUE,TRUE,2,20,https://example.com/plan.pdf,Mi Propiedad
1-3-Bajo-A,3,143,454000,TRUE,TRUE,TRUE,2,52,https://example.com/plan2.pdf,Mi Propiedad
```

## Uso

### Comandos Básicos

```bash
# Modo dry-run (solo validación, no importa)
npm run import:properties -- --file ruta/al/archivo.csv --dry-run

# Importación real
npm run import:properties -- --file ruta/al/archivo.csv

# Con unidades
npm run import:properties -- --file propiedades.csv --units-file unidades.csv

# Especificar locale
npm run import:properties -- --file propiedades.csv --locale es

# Actualizar propiedades existentes
npm run import:properties -- --file propiedades.csv --update

# Modo verbose (muestra más información)
npm run import:properties -- --file propiedades.csv --verbose
```

### Opciones Disponibles

- `--file <archivo>` - **Requerido**. Archivo CSV de propiedades
- `--units-file <archivo>` - Archivo CSV de unidades (opcional)
- `--locale <locale>` - Locale para importar (default: `en`)
- `--dry-run` - Solo validar, no importar nada
- `--update` - Actualizar propiedades existentes (por slug)
- `--verbose, -v` - Mostrar información detallada
- `--help, -h` - Mostrar ayuda

## Flujo de Importación

1. **Validación**: El script valida cada fila del CSV:
   - Campos requeridos
   - Formatos de datos (números, URLs, etc.)
   - Relaciones (categorías, ubicaciones, etc.)

2. **Resolución de Relaciones**:
   - Busca categorías, ubicaciones, status por nombre/slug
   - Crea automáticamente si no existen (si está habilitado)

3. **Subida de Media**:
   - Descarga imágenes desde URLs
   - Sube a Strapi y obtiene IDs
   - Procesa galerías (múltiples imágenes)

4. **Creación/Actualización**:
   - Crea propiedades en Strapi
   - Actualiza si ya existe (modo `--update`)
   - Publica automáticamente

5. **Unidades** (si se proporciona CSV):
   - Vincula unidades a propiedades por título
   - Sube planos (PDFs) como media

## Logs y Errores

- Los logs se muestran en consola con colores
- Si hay errores, se guarda un log JSON en `import-data/logs/`
- Los errores incluyen número de fila y descripción del problema

## Troubleshooting

### Error: STRAPI_TOKEN no está configurado

Verifica que tengas las variables de entorno en `.env`:
```env
STRAPI_HOST=http://localhost:1337
STRAPI_TOKEN=tu_token_aqui
```

### Error: No se puede subir imagen

- Verifica que las URLs sean accesibles
- Asegúrate de que Strapi esté corriendo
- Revisa los permisos del token

### Error: Categoría no encontrada

El script intentará crear la categoría automáticamente. Si falla:
- Verifica los permisos del token en Strapi
- Asegúrate de que el nombre de la categoría sea válido

### Propiedades duplicadas

- Usa `--update` para actualizar existentes
- O modifica los títulos/slugs para que sean únicos

## Notas Importantes

- El script respeta rate limiting con pausas entre requests
- Las imágenes se suben una por una con pausas de 500ms
- Los booleanos en el CSV deben ser `TRUE`/`FALSE` (mayúsculas)
- Las descripciones pueden contener saltos de línea (se convierten a párrafos)
- Los slugs se generan automáticamente desde el título

## Ejemplo Completo

```bash
# 1. Validar primero (dry-run)
npm run import:properties -- --file mi-properties.csv --dry-run --verbose

# 2. Si todo está bien, importar
npm run import:properties -- --file mi-properties.csv --units-file mi-units.csv --locale en --update
```

## Soporte

Para problemas o preguntas, revisa los logs en `import-data/logs/` o contacta al equipo de desarrollo.


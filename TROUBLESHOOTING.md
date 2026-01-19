# Guía de Troubleshooting

## Error 405 al crear propiedades

Si ves este error:
```
Error: Strapi API Error (405): Method Not Allowed
```

**Causa:**
El token de API no tiene permisos para crear propiedades.

**Solución:**
1. **Verificar permisos del token en Strapi:**
   - Ve a Settings → API Tokens
   - Edita tu token
   - Asegúrate de tener permisos de `create` para `propertie` (Properties)
   - También verifica que tenga permisos de `update` y `publish`

2. **Verificar el tipo de token:**
   - El token debe ser de tipo "Full access" o tener permisos específicos para Properties
   - Si creas un token personalizado, asegúrate de incluir:
     - `propertie.create`
     - `propertie.update`
     - `propertie.publish`

3. **Crear un nuevo token con permisos completos:**
   - Settings → API Tokens → Create new API Token
   - Token type: "Full access"
   - O selecciona manualmente los permisos necesarios

## Error 405 al crear categorías/status

Si ves este error:
```
Error: Strapi API Error (405): Method Not Allowed
```

**Causas posibles:**
1. El token de API no tiene permisos para crear categorías/status
2. Las categorías/status deben existir previamente en Strapi

**Soluciones:**
1. **Verificar permisos del token en Strapi:**
   - Ve a Settings → API Tokens
   - Edita tu token
   - Asegúrate de tener permisos de `create` para:
     - `category` (Categories)
     - `status` (Statuses)
     - `location` (Locations)

2. **Crear categorías/status manualmente:**
   - Ve al panel de administración de Strapi
   - Crea las categorías y status que necesitas
   - Luego ejecuta la importación

3. **El script continuará funcionando:**
   - Si las relaciones no se pueden crear, el script mostrará warnings
   - Las propiedades se crearán sin esas relaciones
   - Puedes agregar las relaciones manualmente después

## Error al subir imágenes

Si ves este error:
```
Error subiendo archivo: Internal Server Error
```

**Causas posibles:**
1. El token no tiene permisos para subir archivos
2. Las URLs de las imágenes no son accesibles
3. El tamaño del archivo es demasiado grande

**Soluciones:**
1. **Verificar permisos del token:**
   - El token debe tener permisos de `upload` o `create` en el plugin de upload

2. **Verificar URLs:**
   - Asegúrate de que las URLs sean accesibles públicamente
   - Prueba descargar la imagen manualmente desde el navegador

3. **Verificar tamaño:**
   - Strapi tiene límites de tamaño por defecto
   - Revisa la configuración en Strapi

## Error: STRAPI_TOKEN no configurado

Asegúrate de tener un archivo `.env` en la raíz del proyecto con:
```env
STRAPI_HOST=http://localhost:1337
STRAPI_TOKEN=tu_token_aqui
```

## Verificar configuración

Ejecuta en modo verbose para ver más detalles:
```bash
npm run import -- --file data/properties-example.csv --dry-run --verbose
```


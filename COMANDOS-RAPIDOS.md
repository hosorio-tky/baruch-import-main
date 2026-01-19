# Comandos Rápidos - Referencia

## 🚀 Importación Rápida por Idioma

### Paso 1: Siempre empezar con Inglés (obligatorio)

```bash
npm run import -- --file data/single.csv --units-file data/units.csv --locale en




### Paso 2: Importar traducciones (en cualquier orden)

```bash
# Español
npm run import -- --file data/single-es.csv --units-file data/units.csv --locale es



# Francés
npm run import -- --file data/single-fr.csv --units-file data/units.csv --locale fr



# Alemán
npm run import -- --file data/single-de.csv --units-file data/units.csv --locale de



# Polaco
npm run import -- --file data/single-pl.csv --units-file data/units.csv --locale pl



# Sueco
npm run import -- --file data/single-sv.csv --units-file data/units.csv --locale sv



# Neerlandés
npm run import -- --file data/single-nl.csv --units-file data/units.csv --locale nl


```

## 📋 Tabla de Códigos de Locale

| Idioma | Código | Comando |
|--------|--------|---------|
| Inglés | `en` | `--locale en` |
| Español | `es` | `--locale es` |
| Francés | `fr` | `--locale fr` |
| Alemán | `de` | `--locale de` |
| Polaco | `pl` | `--locale pl` |
| Sueco | `sv` | `--locale sv` |
| Neerlandés | `nl` | `--locale nl` |

## 🔍 Validación Antes de Importar

```bash
# Validar sin importar (dry-run)
npm run import -- --file data/single.csv --locale en --dry-run --verbose
```

## 🔄 Actualizar Propiedad Existente

```bash
npm run import -- --file data/propiedad-en.csv --locale en --update
```

## 📚 Más Información

- **Guía completa:** [GUIA-MULTIIDIOMA.md](./GUIA-MULTIIDIOMA.md)
- **Documentación general:** [README.md](./README.md)
- **Solución de problemas:** [TROUBLESHOOTING.md](./TROUBLESHOOTING.md)


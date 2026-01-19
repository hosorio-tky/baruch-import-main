#!/usr/bin/env node

// Script principal de importación de propiedades desde CSV

// IMPORTANTE: Cargar dotenv PRIMERO usando side-effect import
// Esto carga automáticamente .env desde el directorio raíz
import 'dotenv/config';

import * as path from 'path';
import * as fs from 'fs';
import { parse } from 'csv-parse/sync';
import { strapiClient } from './strapi-client';
import { validatePropertyRow, validateUnitRow, parseBoolean, generateSlug } from './validators';
import { resolveRelations } from './resolve-relations';
import { uploadImageFromUrl, uploadMultipleImages, uploadFileFromUrl } from './upload-media';
import { convertTextToBlocks } from './convert-to-blocks';
import type { CSVPropertyRow, CSVUnitRow, ImportOptions, ImportResult, PropertyToCreate, UnitToCreate } from './types';

// Colores para consola (simple sin dependencias externas)
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  blue: '\x1b[34m',
};

function log(message: string, color: keyof typeof colors = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// Parsear argumentos de línea de comandos
function parseArgs(): Partial<ImportOptions> {
  const args = process.argv.slice(2);
  const options: Partial<ImportOptions> = {
    dryRun: false,
    updateExisting: false,
    verbose: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--update':
        options.updateExisting = true;
        break;
      case '--file':
        options.propertiesFile = args[++i];
        break;
      case '--units-file':
        options.unitsFile = args[++i];
        break;
      case '--locale':
        options.locale = args[++i];
        break;
      case '--verbose':
      case '-v':
        options.verbose = true;
        break;
      case '--help':
      case '-h':
        console.log(`
Uso: npm run import -- [opciones]

Opciones:
  --file <archivo>         Archivo CSV de propiedades (requerido)
  --units-file <archivo>   Archivo CSV de unidades (opcional)
  --locale <locale>        Locale para importar (default: en)
  --dry-run               Solo validar, no importar
  --update                Actualizar propiedades existentes
  --verbose, -v           Mostrar información detallada
  --help, -h              Mostrar esta ayuda

Ejemplos:
  npm run import -- --file data/properties.csv --dry-run
  npm run import -- --file data/properties.csv --units-file data/units.csv --locale en
        `);
        process.exit(0);
        break;
    }
  }

  return options;
}

// Leer y parsear CSV
function readCSV(filePath: string): any[] {
  const fullPath = path.resolve(filePath);
  
  if (!fs.existsSync(fullPath)) {
    throw new Error(`El archivo no existe: ${fullPath}`);
  }

  const fileContent = fs.readFileSync(fullPath, 'utf-8');
  
  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });

  return records;
}

// Procesar una propiedad
async function processProperty(
  row: CSVPropertyRow,
  rowIndex: number,
  options: ImportOptions,
  result: ImportResult,
  propertyDocumentIds?: Map<string, string>
): Promise<void> {
  const propertyTitle = row.title || `Fila ${rowIndex + 2}`;
  
  try {
    log(`\n[${rowIndex + 1}] Procesando: ${propertyTitle}`, 'cyan');

    // Validar
    const validation = validatePropertyRow(row, rowIndex);
    
    if (!validation.valid) {
      result.errors.push({
        row: rowIndex + 2,
        property: propertyTitle,
        error: validation.errors.map(e => `${e.field}: ${e.message}`).join('; '),
      });
      log(`  ❌ Errores de validación: ${validation.errors.map(e => e.message).join(', ')}`, 'red');
      return;
    }

    // Mostrar warnings
    if (validation.warnings.length > 0 && options.verbose) {
      validation.warnings.forEach(warning => {
        result.warnings.push({
          row: rowIndex + 2,
          property: propertyTitle,
          warning: `${warning.field}: ${warning.message}`,
        });
        log(`  ⚠️  Warning: ${warning.message}`, 'yellow');
      });
    }

    if (options.dryRun) {
      log(`  ✓ Validación OK (DRY RUN - no se importará)`, 'green');
      result.success++;
      return;
    }

    // Resolver relaciones
    log(`  Resolviendo relaciones...`, 'blue');
    const locale = options.locale || 'en';
    const relations = await resolveRelations({
      category: row.category,
      property_status: row.property_status,
      location: row.location,
      amenities: row.amenities,
      createIfMissing: true,
      locale,
    });

    // Subir imágenes
    log(`  Subiendo imágenes...`, 'blue');
    
    // Imagen principal
    const mainImageId = await uploadImageFromUrl(row.main_image);
    if (!mainImageId) {
      throw new Error(`No se pudo subir la imagen principal: ${row.main_image}`);
    }

    // Galería
    let galleryIds: number[] = [];
    if (row.gallery) {
      const galleryUrls = row.gallery.split(',').map(url => url.trim()).filter(Boolean);
      galleryIds = await uploadMultipleImages(galleryUrls, 500);
    }

    if (galleryIds.length === 0) {
      throw new Error('Se requiere al menos una imagen en la galería');
    }

    // Generar slug
    const slug = generateSlug(row.title);

    // Crear objeto de propiedad para Strapi
    const propertyData: PropertyToCreate = {
      title: row.title.trim(),
      description: convertTextToBlocks(row.description),
      price: parseFloat(row.price),
      address: row.address.trim(),
      bedrooms: parseInt(row.bedrooms),
      bathrooms: parseInt(row.bathrooms),
      parking_spaces: row.parking_spaces ? parseInt(row.parking_spaces) : undefined,
      lot_area: parseFloat(row.lot_area),
      built_area: parseFloat(row.built_area),
      Map_link: row.Map_link?.trim(),
      is_private: parseBoolean(row.is_private),
      is_featured: parseBoolean(row.is_featured),
      estimated_completion: row.estimated_completion?.trim(),
      highlight: row.highlight?.trim(),
      main_image: mainImageId,
      gallery: galleryIds,
      slug,
      // No incluir publishedAt aquí - se publicará después con publishProperty
    };

    // Agregar relaciones (solo si se resolvieron correctamente)
    // En Strapi v5, DEBEMOS usar documentId para relaciones
    if (relations.category) {
      propertyData.category = relations.category.documentId;
      log(`  ✅ Asignando categoría: ${relations.category.documentId}`, 'green');
    } else if (row.category) {
      log(`  ⚠️  Warning: No se pudo resolver categoría "${row.category}" - la propiedad se creará sin categoría`, 'yellow');
      result.warnings.push({
        row: rowIndex + 2,
        property: propertyTitle,
        warning: `Categoría "${row.category}" no encontrada ni creada`,
      });
    }
    
    if (relations.property_status) {
      propertyData.property_status = relations.property_status.documentId;
      log(`  ✅ Asignando property_status: ${relations.property_status.documentId}`, 'green');
    } else if (row.property_status) {
      log(`  ⚠️  Warning: No se pudo resolver status "${row.property_status}" - la propiedad se creará sin status`, 'yellow');
      result.warnings.push({
        row: rowIndex + 2,
        property: propertyTitle,
        warning: `Status "${row.property_status}" no encontrado ni creado`,
      });
    }
    
    if (relations.location) {
      propertyData.location = relations.location.documentId;
      log(`  ✅ Asignando location: ${relations.location.documentId}`, 'green');
    } else if (row.location) {
      log(`  ⚠️  Warning: No se pudo resolver location "${row.location}" - la propiedad se creará sin location`, 'yellow');
    }
    
    if (relations.amenities && relations.amenities.length > 0) {
      propertyData.amenities = relations.amenities.map(a => a.documentId);
      log(`  ✅ Asignando ${relations.amenities.length} amenity(ies): ${relations.amenities.map(a => a.documentId).join(', ')}`, 'green');
    } else if (row.amenities) {
      log(`  ⚠️  Warning: No se pudieron resolver amenities "${row.amenities}"`, 'yellow');
    }
    
    // Log del objeto completo antes de enviar (solo las claves, no valores completos)
    log(`  📦 Datos a enviar: title, description, price, address, bedrooms, bathrooms, ${propertyData.category ? 'category, ' : ''}${propertyData.property_status ? 'property_status, ' : ''}${propertyData.location ? 'location, ' : ''}${propertyData.amenities ? 'amenities, ' : ''}...`, 'blue');

    // Crear o actualizar propiedad
    log(`  Creando/actualizando propiedad en Strapi (locale: ${locale})...`, 'blue');
    
    let property;
    try {
      property = await strapiClient.createOrUpdateProperty(
        propertyData,
        locale,
        options.updateExisting
      );
      log(`  ✅ Propiedad creada/actualizada: ${property.documentId}`, 'green');
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      
      // Si el error es 405 pero la propiedad se creó, intentar continuar
      if (errorMsg.includes('405')) {
        log(`  ⚠️  Error 405 al crear propiedad, verificando si se creó...`, 'yellow');
        
        // Intentar buscar la propiedad por slug
        const foundProperty = await strapiClient.findPropertyBySlugOrTitle(propertyData.slug!, locale);
        if (foundProperty) {
          log(`  ✅ Propiedad encontrada después del error: ${foundProperty.documentId}`, 'green');
          property = foundProperty;
        } else {
          throw error; // Si no se encontró, lanzar el error
        }
      } else {
        throw error;
      }
    }
    
    // Actualizar relaciones si no se asignaron correctamente
    log(`  🔗 Verificando y actualizando relaciones...`, 'blue');
    const updateData: any = {};
    let needsUpdate = false;
    
    if (relations.property_status && propertyData.property_status) {
      updateData.property_status = propertyData.property_status;
      needsUpdate = true;
      log(`  📝 Actualizando property_status: ${propertyData.property_status}`, 'blue');
    }
    
    if (relations.location && propertyData.location) {
      updateData.location = propertyData.location;
      needsUpdate = true;
      log(`  📝 Actualizando location: ${propertyData.location}`, 'blue');
    }
    
    if (relations.amenities && propertyData.amenities && propertyData.amenities.length > 0) {
      updateData.amenities = propertyData.amenities;
      needsUpdate = true;
      log(`  📝 Actualizando amenities: ${propertyData.amenities.join(', ')}`, 'blue');
    }
    
    // Si hay relaciones que actualizar, hacerlo ahora
    if (needsUpdate) {
      try {
        await strapiClient.updatePropertyRelations(property.documentId, updateData, locale);
        log(`  ✅ Relaciones actualizadas correctamente`, 'green');
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        log(`  ⚠️  Warning: No se pudieron actualizar todas las relaciones: ${errorMsg}`, 'yellow');
        result.warnings.push({
          row: rowIndex + 2,
          property: propertyTitle,
          warning: `No se pudieron actualizar todas las relaciones: ${errorMsg}`,
        });
      }
    }

    // Publicar propiedad
    try {
      await strapiClient.publishProperty(property.documentId, locale);
      log(`  ✅ Propiedad publicada`, 'green');
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      log(`  ⚠️  Warning: No se pudo publicar la propiedad: ${errorMsg}`, 'yellow');
    }
    
    // Guardar documentId para vincular unidades
    if (propertyDocumentIds) {
      propertyDocumentIds.set(propertyTitle, property.documentId);
    }
    
    result.success++;

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    result.errors.push({
      row: rowIndex + 2,
      property: propertyTitle,
      error: errorMessage,
    });
    log(`  ❌ Error: ${errorMessage}`, 'red');
  }
}

// Procesar unidades
async function processUnits(
  unitsRows: CSVUnitRow[],
  propertyTitle: string,
  propertyDocumentId: string,
  options: ImportOptions,
  result: ImportResult
): Promise<void> {
  if (unitsRows.length === 0) return;

  log(`\n  Procesando ${unitsRows.length} unidad(es) para "${propertyTitle}"...`, 'blue');

  const units: UnitToCreate[] = [];

  for (const row of unitsRows) {
    try {
      const validation = validateUnitRow(row, 0);
      
      if (!validation.valid) {
        result.warnings.push({
          row: 0,
          property: propertyTitle,
          warning: `Unidad ${row.housing_number}: ${validation.errors.map(e => e.message).join(', ')}`,
        });
        continue;
      }

      // Subir archivo de plano si existe
      let floorId: number | undefined;
      if (row.floor && row.floor.trim() !== '') {
        floorId = await uploadFileFromUrl(row.floor) || undefined;
      }

      const unit: UnitToCreate = {
        housing_number: row.housing_number.trim(),
        bedrooms: row.bedrooms.trim(),
        built_area: row.built_area.trim(),
        price: row.price.trim(),
        storage_room: parseBoolean(row.storage_room),
        garage: parseBoolean(row.garage),
        is_available: parseBoolean(row.is_available),
        bathrooms: isNaN(parseInt(row.bathrooms)) ? 0 : parseInt(row.bathrooms),
        exterior_area: row.exterior_area.trim(),
        floor: floorId,
      };

      units.push(unit);
    } catch (error) {
      result.warnings.push({
        row: 0,
        property: propertyTitle,
        warning: `Unidad ${row.housing_number}: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  if (units.length > 0 && !options.dryRun) {
    try {
      await strapiClient.addUnitsToProperty(propertyDocumentId, units, options.locale);
      log(`  ✅ ${units.length} unidad(es) agregada(s)`, 'green');
    } catch (error) {
      result.errors.push({
        row: 0,
        property: propertyTitle,
        error: `Error agregando unidades: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }
}

// Función principal
async function main() {
  log('\n🚀 Iniciando importación de propiedades\n', 'bright');

  // Parsear argumentos
  const args = parseArgs();

  if (!args.propertiesFile) {
    log('❌ Error: Se requiere el archivo CSV con --file', 'red');
    process.exit(1);
  }

  const options: ImportOptions = {
    dryRun: args.dryRun || false,
    locale: args.locale || 'en',
    updateExisting: args.updateExisting || false,
    propertiesFile: args.propertiesFile,
    unitsFile: args.unitsFile,
    verbose: args.verbose || false,
  };

  // Verificar variables de entorno (solo si no es dry-run)
  if (!options.dryRun) {
    if (!process.env.STRAPI_HOST || !process.env.STRAPI_TOKEN) {
      log('❌ Error: STRAPI_HOST y STRAPI_TOKEN deben estar configurados en .env', 'red');
      log('   Para modo dry-run no se requiere el token', 'yellow');
      if (options.verbose) {
        log(`   STRAPI_HOST: ${process.env.STRAPI_HOST ? '✅' : '❌'}`, 'cyan');
        log(`   STRAPI_TOKEN: ${process.env.STRAPI_TOKEN ? '✅ (configurado)' : '❌'}`, 'cyan');
        log(`   Archivo .env buscado en: ${path.resolve(process.cwd(), '.env')}`, 'cyan');
      }
      process.exit(1);
    }
  } else {
    log('🔍 MODO DRY-RUN: Solo validación, no se importará nada\n', 'yellow');
    if (!process.env.STRAPI_HOST) {
      log('⚠️  Advertencia: STRAPI_HOST no está configurado (solo necesario para importación real)', 'yellow');
    }
  }

  const result: ImportResult = {
    total: 0,
    success: 0,
    errors: [],
    warnings: [],
    skipped: 0,
  };

  try {
    // Leer CSV de propiedades
    log(`📖 Leyendo CSV: ${options.propertiesFile}`, 'cyan');
    const propertiesRows: CSVPropertyRow[] = readCSV(options.propertiesFile);
    result.total = propertiesRows.length;
    log(`   Encontradas ${propertiesRows.length} propiedad(es)\n`, 'green');

    // Leer CSV de unidades si se proporciona
    let unitsRows: CSVUnitRow[] = [];
    const unitsByProperty: Map<string, CSVUnitRow[]> = new Map();

    if (options.unitsFile) {
      log(`📖 Leyendo CSV de unidades: ${options.unitsFile}`, 'cyan');
      unitsRows = readCSV(options.unitsFile);
      log(`   Encontradas ${unitsRows.length} unidad(es)\n`, 'green');

      // Agrupar unidades por propiedad (si tienen property_title)
      unitsRows.forEach(unit => {
        if (unit.property_title) {
          const title = unit.property_title.trim();
          if (!unitsByProperty.has(title)) {
            unitsByProperty.set(title, []);
          }
          unitsByProperty.get(title)!.push(unit);
        }
      });
    }

    // Procesar cada propiedad
    const propertyDocumentIds: Map<string, string> = new Map(); // Para vincular unidades

    for (let i = 0; i < propertiesRows.length; i++) {
      const row = propertiesRows[i];
      
      // Procesar propiedad
      await processProperty(row, i, options, result, propertyDocumentIds);

      // Pausa entre propiedades para evitar rate limiting
      if (i < propertiesRows.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    // Procesar unidades si se proporcionó el CSV
    if (unitsRows.length > 0 && !options.dryRun) {
      log(`\n📦 Procesando unidades...`, 'cyan');
      
      for (const [propertyTitle, units] of unitsByProperty.entries()) {
        const propertyDocId = propertyDocumentIds.get(propertyTitle);
        if (propertyDocId) {
          await processUnits(units, propertyTitle, propertyDocId, options, result);
        } else {
          result.warnings.push({
            row: 0,
            property: propertyTitle,
            warning: `No se encontró la propiedad para vincular unidades`,
          });
        }
      }
    }

    // Mostrar resumen
    log('\n' + '='.repeat(60), 'bright');
    log('📊 RESUMEN DE IMPORTACIÓN', 'bright');
    log('='.repeat(60), 'bright');
    log(`Total procesadas: ${result.total}`, 'cyan');
    log(`✅ Exitosas: ${result.success}`, 'green');
    log(`❌ Errores: ${result.errors.length}`, result.errors.length > 0 ? 'red' : 'reset');
    log(`⚠️  Warnings: ${result.warnings.length}`, result.warnings.length > 0 ? 'yellow' : 'reset');
    log(`⏭️  Omitidas: ${result.skipped}`, 'reset');

    if (result.errors.length > 0) {
      log('\n❌ ERRORES:', 'red');
      result.errors.forEach(error => {
        log(`  Fila ${error.row} (${error.property}): ${error.error}`, 'red');
      });
    }

    if (result.warnings.length > 0 && options.verbose) {
      log('\n⚠️  WARNINGS:', 'yellow');
      result.warnings.slice(0, 10).forEach(warning => {
        log(`  ${warning.property}: ${warning.warning}`, 'yellow');
      });
      if (result.warnings.length > 10) {
        log(`  ... y ${result.warnings.length - 10} más`, 'yellow');
      }
    }

    // Guardar log si hay errores
    if (result.errors.length > 0) {
      // Determinar directorio de logs (relativo al directorio de trabajo actual)
      const logDir = path.resolve(process.cwd(), 'logs');
      if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
      }
      const logFile = path.join(logDir, `import-${Date.now()}.log`);
      const logContent = JSON.stringify(result, null, 2);
      fs.writeFileSync(logFile, logContent);
      log(`\n📝 Log guardado en: ${logFile}`, 'cyan');
    }

    log('\n✅ Proceso completado\n', 'green');
    
    process.exit(result.errors.length > 0 ? 1 : 0);
  } catch (error) {
    log(`\n❌ Error fatal: ${error instanceof Error ? error.message : String(error)}`, 'red');
    if (error instanceof Error && error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

// Ejecutar
main().catch(error => {
  log(`\n❌ Error no manejado: ${error}`, 'red');
  process.exit(1);
});


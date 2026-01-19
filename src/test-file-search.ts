#!/usr/bin/env node

// Script de prueba para verificar la búsqueda de archivos en Strapi v5

import 'dotenv/config';
import { strapiClient } from './strapi-client';

async function testFileSearch() {
  const testUrl = 'https://inviting-angel-c3362cfe53.media.strapiapp.com/Adagio_terraza_adosado_scaled_b4abc3af6d.jpg';
  
  console.log('🔍 Probando búsqueda de archivo...');
  console.log(`URL: ${testUrl}\n`);
  
  // Buscar archivo
  const fileId = await strapiClient.findFileByUrlOrName(testUrl);
  
  if (fileId) {
    console.log(`✅ Archivo encontrado con ID: ${fileId}`);
  } else {
    console.log(`❌ Archivo NO encontrado`);
  }
  
  // También probar listar algunos archivos para ver la estructura
  console.log('\n📋 Listando últimos 5 archivos para ver estructura...');
  try {
    const response = await fetch(
      `${process.env.STRAPI_HOST}/api/upload/files?pagination[limit]=5&sort=createdAt:desc`,
      {
        headers: {
          'Authorization': `Bearer ${process.env.STRAPI_TOKEN}`,
        },
      }
    );
    
    const data = await response.json();
    console.log('\nEstructura de respuesta:');
    console.log(JSON.stringify(data, null, 2).substring(0, 1000));
  } catch (error) {
    console.error('Error al listar archivos:', error);
  }
}

testFileSearch().catch(console.error);


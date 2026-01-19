import 'dotenv/config';
import { strapiClient } from './strapi-client';

async function main() {
  console.log('🕵️‍♂️ Iniciando diagnóstico de permisos...');
  
  // 1. Verificar Token
  const token = process.env.STRAPI_TOKEN;
  if (!token) {
    console.error('❌ No hay STRAPI_TOKEN en .env');
    return;
  }
  console.log(`🔑 Token configurado (primeros 10 caracteres): ${token.substring(0, 10)}...`);

  // 2. Buscar propiedad base (Adagio en inglés)
  console.log('\n🔍 Buscando propiedad "Adagio" (en)...');
  const adagio = await strapiClient.findPropertyBySlugOrTitle('adagio', 'en');
  
  if (!adagio) {
    console.error('❌ No se encontró la propiedad "Adagio" en inglés. Asegúrate de que existe.');
    return;
  }
  console.log(`✅ Propiedad encontrada: ID=${adagio.id}, DocumentID=${adagio.documentId}`);

  // 3. Probar GET localizations (Debería funcionar si hay permisos de lectura)
  console.log('\n📡 Probando GET /localizations (Lectura)...');
  try {
    const response = await fetch(`${process.env.STRAPI_HOST}/api/properties/${adagio.documentId}?populate=localizations`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    console.log(`   Status: ${response.status} ${response.statusText}`);
    if (response.ok) {
        const data: any = await response.json();
        console.log('   ✅ Lectura OK. Localizaciones actuales:', data.data?.localizations || 'Ninguna');
    } else {
        console.log('   ❌ Falló lectura de localizaciones');
    }
  } catch (e) {
    console.error('   ❌ Error de red:', e);
  }

  // 4. Probar POST /localizations (El que falla)
  console.log('\n🛠 Probando POST /localizations (Creación - Simulación)...');
  const endpoint = `${process.env.STRAPI_HOST}/api/properties/${adagio.documentId}/localizations`;
  console.log(`   Endpoint objetivo: ${endpoint}`);
  
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
      },
      // Body de prueba mínimo
      body: JSON.stringify({ 
        locale: 'es', 
        title: 'Test Debug Auto' 
      })
    });
    
    console.log(`   👉 RESPUESTA SERVIDOR: ${response.status} ${response.statusText}`);
    const text = await response.text();
    console.log(`   Cuerpo respuesta: ${text.substring(0, 200)}...`);

    if (response.status === 405) {
        console.log('\n⚠️  CONCLUSIÓN: El servidor dice "Method Not Allowed" (405).');
        console.log('    Posibles causas:');
        console.log('    1. El endpoint no es ese (¿Estás en Strapi v4 o v5? DocumentID sugiere v5).');
        console.log('    2. El plugin i18n no está habilitado para "Property".');
    } else if (response.status === 403) {
        console.log('\n⚠️  CONCLUSIÓN: Permisos insuficientes (403). Revisa el token.');
    } else if (response.status === 200 || response.status === 201) {
        console.log('\n✅  CONCLUSIÓN: ¡Funcionó! El problema podría estar en el código del script original.');
    }
    
  } catch (e) {
    console.error('   ❌ Error de red:', e);
  }
}

main();


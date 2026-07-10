// ============================================================
// checkMembers.js (o el archivo que estés usando)
// ============================================================
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { spotifyLogin, closeBrowser } = require('./login'); // <-- Importamos la función de login

// Ruta de cookies (se la pasaremos a spotifyLogin, aunque ya tiene su propia ruta por defecto)
// Si quieres usar una ruta personalizada, descomenta y modifica:
// const COOKIES_PATH = path.join(__dirname, 'mis-cookies.json');

/**
 * Función principal que:
 * 1. Inicia sesión con spotifyLogin
 * 2. Extrae los miembros de la familia usando la página autenticada
 * 3. Retorna los datos extraídos
 */
async function checkMembers(cookiesPath) {
  let browser, page;
  const s_section = "#__next > div > main > div:nth-child(3) > div > section"
  const s_address = "#__next > div > main > div:nth-child(3) > div > section > div.Shared__AddressMembersWrapper-sc-1b697e5c-1.bRDZEM > section > div > div"
  const s_memberCount = "#__next > div > main > div:nth-child(3) > div > section > div.Shared__AddressMembersWrapper-sc-1b697e5c-1.bRDZEM > div > p.Type__TypeElement-sc-goli3j-0.csGvix.Shared__CardSubtitle-sc-3ea1aed2-4.BMIMH"
  const s_members = 'li[data-encore-id="typeListItem"]'
  const s_memberName = '.encore-text-body-medium'

  try {
    // === 1. Iniciar sesión usando la función reutilizable ===
    // Si no pasas cookiesPath, usará la ruta por defecto definida en spotifyLogin
    const result = await spotifyLogin(cookiesPath); 
    browser = result.browser;
    page = result.page;

    await page.waitForSelector('iframe'); 
    const frameHandle = await page.$('iframe');
    const frame = await frameHandle.contentFrame();

    await frame.waitForSelector(s_section, { timeout: 5000 });
    const elemento = await frame.$(s_section);

    // 1. Dirección
    await frame.waitForSelector(s_address);
    const address = await frame.$eval(s_address, el => el.textContent.trim());
    console.log('📍 Dirección:', address);

    // 2. Numero De Miembros
    await frame.waitForSelector(s_memberCount);
    var memberCount = await frame.$eval(s_memberCount, el => el.textContent.trim());
    memberCount = memberCount[0]
    console.log('📊 Miembros:', memberCount);

    // 3. Lista de miembros (nombre y rol)
    await frame.waitForSelector(s_members);
    const names = await frame.$$eval(
      s_members,
      (cards, nameSelector) =>
        cards.map(card => {
          const nameElement = card.querySelector(nameSelector);
          var name = (nameElement ? nameElement.textContent.trim() : 'Desconocido')
          if (!name.endsWith("cuenta disponible")){
            return name;
          }
          return false
        }),
      s_memberName
    );

    console.log('👥 Miembros:');
    names.forEach((name, i) => console.log(`${i + 1}. ${name}`));

    // 4. Enlace de invitación
    await frame.waitForSelector('input[data-testid="invite-link"]');
    const inviteLink = await frame.$eval('input[data-testid="invite-link"]', el => el.value);
    console.log('🔗 Enlace de invitación:', inviteLink);

    return {
      browser,
      page,
      "address": address,
      "memberCount": memberCount,
      "members": names,
      "inviteLink": inviteLink
    }

  } catch (error) {
    console.error('\n❌ Error en checkMembers:', error.message);
    // Si el error ocurrió antes de que se asignaran browser/page, estarán undefined
    if (browser) {
      await closeBrowser(browser); // Cerramos el navegador si estaba abierto
    }
    // Relanzamos el error para que el llamador pueda manejarlo
    throw error;
  } finally {
    // Si quieres cerrar el navegador automáticamente después de extraer,
    // puedes hacerlo aquí (pero quizá quieras mantenerlo abierto para otras tareas).
    // Por ahora, lo dejamos abierto para que puedas inspeccionar o hacer más acciones.
    // Si prefieres cerrarlo siempre, descomenta la siguiente línea:
    // if (browser) await closeBrowser(browser);
  }
}

// === Ejecución directa si se llama al script ===
// Si este archivo se ejecuta directamente (no como módulo), corre la función.
if (require.main === module) {
  (async () => {
    try {
      // Puedes pasar una ruta personalizada de cookies si lo deseas
      // const cookiesPath = path.join(__dirname, 'spotify-cookies.json');
      const result = await checkMembers(); // Usa la ruta por defecto
      console.log('✅ Proceso completado. Datos:', result);
      // El navegador permanece abierto; el usuario puede cerrarlo manualmente o
      // podemos cerrarlo después de un tiempo, pero lo dejamos abierto para depuración.
      console.log('🖥️  Navegador abierto. Presiona Ctrl+C para salir.');
    } catch (error) {
      console.error('❌ Falló la ejecución:', error.message);
      process.exit(1);
    }
  })();
}

module.exports = { checkMembers };
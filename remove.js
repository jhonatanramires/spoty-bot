require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { spotifyLogin, closeBrowser } = require('./login'); 

async function removeMember(name,cookiesPath) {
  let browser, page;
  const s_section = "#__next > div > main > div:nth-child(3) > div > section"
  const s_members = 'li[data-encore-id="typeListItem"]'
  const s_remove = '#__next > div > main > div.MemberActionsSection__Section-sc-8a16c9c7-0.hxghQm > div:nth-child(2) > section > button'
  const s_remove_r = '#__next > div > main > div > div.RemoveMember__RemoveMemberWrapper-sc-c9c69617-0.cVkUPa.encore-dark-theme > div.RemoveMember__ButtonsWrapper-sc-c9c69617-1.iHbUgg > button.encore-text-body-medium-bold.e-91180-button--full-width.e-91180-focus-border.e-91180-button-primary.e-91180-button > span'

  try {
    // === 1. Iniciar sesión  ===
    // Si no pasas cookiesPath, usará la ruta por defecto definida en spotifyLogin
    const result = await spotifyLogin(cookiesPath); 
    browser = result.browser;
    page = result.page;

    await page.waitForSelector('iframe'); 
    const frameHandle = await page.$('iframe');
    const frame = await frameHandle.contentFrame();

    await frame.waitForSelector(s_section, { timeout: 5000 });
    
    // esperar seccion
    const elemento = await frame.$(s_section);

    // esperar lista de miembros
    await frame.waitForSelector(s_members);

    const memberElements = await frame.$$(s_members);

    let user = null;
    for (const el of memberElements) {
      const text = await el.evaluate(node => node.textContent);
      if (text.includes(name)) {
        user = el;
        break;
      }
    }
    if (!user) {
      throw new Error('No se encontró el miembro "kare_jhon"');
    }

    console.log(user)
    await user.click();
    console.log('✅ Click en kare_jhon realizado y navegación completada.');

    await page.waitForSelector('iframe'); 
    const frameHandle1 = await page.$('iframe');
    const frame1 = await frameHandle1.contentFrame();

    await frame1.waitForSelector(s_remove);
    const remove = await frame1.$(s_remove);
    await remove.click()

    await page.waitForSelector('iframe'); 
    const frameHandle2 = await page.$('iframe');
    const frame2 = await frameHandle2.contentFrame();

    await frame2.waitForSelector(s_remove_r);
    const remove2 = await frame2.$(s_remove_r);
    await remove2.click()

    
    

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
      const result = await removeMember('kare_jhon'); // Usa la ruta por defecto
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

module.exports = { removeMember };
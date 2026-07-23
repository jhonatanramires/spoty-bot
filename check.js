// ============================================================
// checkMembers.js
// ============================================================
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spotifyLogin, closeBrowser } from './login.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Función principal que:
 * 1. Inicia sesión con spotifyLogin
 * 2. Extrae los miembros de la familia (ID y Nombre) usando la página autenticada
 * 3. Retorna los datos extraídos
 */
async function checkMembers(cookiesJson, endBrowser = true, headless = true) {
  let browser, page;
  const s_section = "#__next > div > main > div:nth-child(3) > div > section";
  const s_address = "#__next > div > main > div:nth-child(3) > div > section > div.Shared__AddressMembersWrapper-sc-1b697e5c-1.bRDZEM > section > div > div";
  const s_memberCount = "#__next > div > main > div:nth-child(3) > div > section > div.Shared__AddressMembersWrapper-sc-1b697e5c-1.bRDZEM > div > p.Type__TypeElement-sc-goli3j-0.csGvix.Shared__CardSubtitle-sc-3ea1aed2-4.BMIMH";
  const s_members = 'li[data-encore-id="typeListItem"]';
  const s_memberName = '.encore-text-body-medium';

  try {
    const result = await spotifyLogin(cookiesJson, headless); 
    browser = result.browser;
    page = result.page;

    await page.waitForSelector('iframe'); 
    const frameHandle = await page.$('iframe');
    const frame = await frameHandle.contentFrame();

    await frame.waitForSelector(s_section, { timeout: 5000 });

    // 1. Dirección
    await frame.waitForSelector(s_address);
    const address = await frame.$eval(s_address, el => el.textContent.trim());
    console.log('📍 Dirección:', address);

    // 2. Número de Miembros
    await frame.waitForSelector(s_memberCount);
    var memberCount = await frame.$eval(s_memberCount, el => el.textContent.trim());
    memberCount = memberCount[0];
    console.log('📊 Miembros:', memberCount);

    // 3. Lista de miembros (Obteniendo Objetos con { id, name })
    await frame.waitForSelector(s_members);
    const members = await frame.$$eval(
      s_members,
      (cards, nameSelector) => {
        return cards
          .map(card => {
            const nameElement = card.querySelector(nameSelector);
            const name = nameElement ? nameElement.textContent.trim() : 'Desconocido';

            // Descartar ranuras vacías
            if (name.endsWith("cuenta disponible")) {
              return null;
            }

            // Buscar el enlace <a> que contiene el ID único
            const linkElement = card.querySelector('a[data-testid="link-item"]');
            let id = null;

            if (linkElement) {
              const href = linkElement.getAttribute('href') || '';
              // Extrae el UUID de la ruta (e.g. "/co-es/account/family/member/a64114e2-...")
              const match = href.match(/\/member\/([a-f0-9-]+)/i);
              if (match && match[1]) {
                id = match[1];
              }
            }

            return {
              id: id,   // String UUID o null (en caso de ser Administrador)
              name: name // Nombre visible en la cuenta
            };
          })
          .filter(Boolean); // Filtra los elementos nulos (ranuras libres)
      },
      s_memberName
    );

    console.log('👥 Miembros detectados:');
    members.forEach((m, i) => console.log(`${i + 1}. ${m.name} | ID: ${m.id || 'N/A (Titular)'}`));

    // 4. Enlace de invitación
    await frame.waitForSelector('input[data-testid="invite-link"]');
    const inviteLink = await frame.$eval('input[data-testid="invite-link"]', el => el.value);
    console.log('🔗 Enlace de invitación:', inviteLink);

    if (endBrowser){
      await closeBrowser(browser);
    }

    return {
      browser,
      page,
      address,
      memberCount,
      members, // Ahora devuelve array de objetos: [{ id: "...", name: "..." }]
      inviteLink
    };

  } catch (error) {
    console.error('\n❌ Error en checkMembers:', error.message);
    if (browser) {
      await closeBrowser(browser);
    }
    throw error;
  }
}

// === Ejecución directa si se llama al script ===
if (process.argv[1] === __filename) {
  (async () => {
    try {
      const result = await checkMembers(); 
      console.log('✅ Proceso completado. Datos:', JSON.stringify(result.members, null, 2));
    } catch (error) {
      console.error('❌ Falló la ejecución:', error.message);
      process.exit(1);
    }
  })();
}

export { checkMembers };
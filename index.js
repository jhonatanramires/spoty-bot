import { spotifyLogin, closeBrowser } from './login.js'; 
import { removeMember } from './removeMember.js';
import { checkMembers } from './checkMembers.js';

export function printMsg() {
  console.log("This is a message from the demo package");
}

export { spotifyLogin, closeBrowser, removeMember, checkMembers };
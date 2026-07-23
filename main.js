import { checkMembers } from "./check.js";
import spoCookie from "./spotify-cookies.json" with { type: "json" }

await checkMembers(spoCookie["C"], false,false)
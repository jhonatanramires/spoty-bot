const { spotifyLogin, closeBrowser } = require('./login.js'); 

const { removeMember } = require('./remove.js')

const { checkMembers } = require('./check.js')

exports.printMsg = function() {
  console.log("This is a message from the demo package");
}

exports.spotifyLogin = spotifyLogin

exports.closeBrowser = closeBrowser

exports.removeMember = removeMember

exports.checkMembers = checkMembers
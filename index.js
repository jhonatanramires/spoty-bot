const { spotifyLogin, closeBrowser } = require('./login'); 

exports.printMsg = function() {
  console.log("This is a message from the demo package");
}

exports.spotifyLogin = spotifyLogin

exports.closeBrowser = closeBrowser
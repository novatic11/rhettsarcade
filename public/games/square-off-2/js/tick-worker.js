/* Keeps a multiplayer fight running when the browser slows down a tab you've switched away from. */
setInterval(() => postMessage(0), 1000 / 60);

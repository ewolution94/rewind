// Preloaded into old servers: whatever port and host they ask for, they get 127.0.0.1:TM_PORT.
const net = require('net');
const listen = net.Server.prototype.listen;
net.Server.prototype.listen = function (...args) {
  const cb = args.find(x => typeof x === 'function');
  return listen.call(this, { port: +process.env.TM_PORT, host: '127.0.0.1' }, cb);
};

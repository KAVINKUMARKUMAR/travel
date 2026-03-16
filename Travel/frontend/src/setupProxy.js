const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  app.use(
    '/api',  // proxy only requests starting with /api
    createProxyMiddleware({
      target: 'http://localhost:8000',  // your Django server address
      changeOrigin: true,
    })
  );
};

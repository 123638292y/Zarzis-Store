// config-overrides.js
module.exports = function override(config) {
  config.resolve.fallback = {
    fs: false,
    stream: false,
    zlib: false,
  };
  return config;
};

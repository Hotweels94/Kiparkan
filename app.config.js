/**
 * Config dynamique : reprend app.json et ajoute la clé Google Maps d'Android
 * (variable GOOGLE_MAPS_ANDROID_API_KEY, à mettre dans .env.local ou dans les variables EAS).
 * Sur iPhone, la carte utilise Apple Plans et n'a pas besoin de clé.
 */
module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    ['react-native-maps', { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY }],
    [
      'expo-image-picker',
      {
        photosPermission: 'Kiparkan accède à tes photos seulement pour choisir ta photo de profil.',
        cameraPermission: false,
        microphonePermission: false,
      },
    ],
  ],
});

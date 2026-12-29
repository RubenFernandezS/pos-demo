export const environment = {
  production: true,
  apiUrl: 'https://ferseg.cloud/pos-api/api',
  inactivityTimeout: 30 * 60 * 1000, // 30 minutos
  sessionTimeout: 8 * 60 * 60 * 1000, // 8 horas
};

// Para publicar usar: ng build --configuration production --base-href /pos/

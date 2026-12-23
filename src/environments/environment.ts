export const environment = {
  production: typeof window !== 'undefined' && window.location?.hostname !== 'localhost' && window.location?.hostname !== '127.0.0.1',
  apiUrl:
    typeof window !== 'undefined' && (window.location?.hostname === 'localhost' || window.location?.hostname === '127.0.0.1')
      ? 'http://localhost:3000/api/v1'
      : 'https://aquapro-aquaadminbackend-tcvwmp-ae392b-150-136-66-155.sslip.io/api/v1',
  googleClientId: '433909911409-ecqpt3ha9nhupfqqt81e09uqktej4708.apps.googleusercontent.com',
};

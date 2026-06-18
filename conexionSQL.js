// Importa la librería dotenv para leer variables de entorno
import dotenv from 'dotenv';
// Carga las variables definidas en el archivo .env
dotenv.config();

// Lista de variables obligatorias para la conexión
const requiredVars = ['DB_SERVER', 'DB_USER', 'DB_PASSWORD', 'DB_PORT', 'DB_NAME'];
// Verifica si falta alguna variable de entorno
const missingVars = requiredVars.filter(varName => !process.env[varName]);
// Si faltan variables, genera un error y detiene la ejecución
if (missingVars.length > 0) {
  throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
}
// Objeto de configuración utilizado por Tedious
const config = {
  server: process.env.DB_SERVER,// Nombre o dirección IP del servidor SQL Server
  authentication: { // Configuración de autenticación
    type: 'default', // Tipo de autenticación SQL Server
    options: {
      userName: process.env.DB_USER, // Usuario de SQL Server
      password: process.env.DB_PASSWORD   // Contraseña del usuario
    }
  },
  // Opciones generales de conexión
  options: {
    port: parseInt(process.env.DB_PORT, 10), // Puerto de SQL Server
    database: process.env.DB_NAME,  // Base de datos a utilizar
    trustServerCertificate: true // Acepta certificados del servidor
  }
};
// Exporta la configuración para ser usada en otros archivos
export default config;
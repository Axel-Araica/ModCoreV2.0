// Importa las clases necesarias para trabajar con SQL Server
import { Connection, Request } from "tedious";
// Importa la configuración de conexión desde conexionSQL.js
import config from "./conexionSQL.js";
// Crea una nueva conexión utilizando la configuración definida
const connection = new Connection(config);
// Intenta conectarse a SQL Server
connection.connect();
// Evento que se ejecuta cuando la conexión finaliza
connection.on("connect", (err) => {
  // Si ocurre un error durante la conexión
  if (err) {
    console.error("Error de conexión:", err);
    return;
  }
// Mensaje de éxito
  console.log("Conexión exitosa a SQL Server");
// Crea una consulta SQL        // Consulta que obtiene todos los usuarios        
  const request = new Request("SELECT * FROM usuario", (err, rowCount) => {// Callback que se ejecuta cuando termina la consulta
    // Si ocurre un error al ejecutar el SELECT
    if (err) {
      console.error("Error en la consulta:", err);
    } else {
       // Muestra cuántos registros fueron encontrados
      console.log(`Consulta ejecutada, filas: ${rowCount}`);
    }
    // Cierra la conexión con SQL Server
    connection.close();
  });
// Evento que se ejecuta por cada fila encontrada
  request.on("row", (columns) => {
    // Objeto donde se almacenará la fila actual
    const fila = {};
    // Recorre todas las columnas recibidas
    columns.forEach(col => fila[col.metadata.colName] = col.value);// Crea propiedades dinámicamente
    // Muestra la fila completa
    console.log("Fila:", fila);
  });
// Ejecuta la consulta SQL
  connection.execSql(request);
});

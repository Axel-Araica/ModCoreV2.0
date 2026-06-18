// Importa las clases necesarias para trabajar con SQL Server
import { Connection, Request, TYPES } from "tedious";
// Importa la configuración de conexión desde conexionSQL.js
import config from "./conexionSQL.js";
// Importa bcrypt para cifrar (hashear) contraseñas
import bcrypt from "bcrypt";
// Función principal que se encargará de hashear todas las contraseñas
async function hashAllPasswords() {
  const users = []; // Arreglo donde se almacenarán temporalmente los usuarios obtenidos de la BD
  // Retorna una Promesa porque el proceso es asíncrono
  return new Promise((resolve, reject) => {
    const connection = new Connection(config);// Crea una nueva conexión a SQL Server
// Intenta conectarse al servidor SQL
    connection.connect((err) => {
      // Si ocurre un error durante la conexión
      if (err) {
        console.error("Error de conexión:", err);
        reject(err);
        return;
      }

      console.log("Conexión exitosa a SQL Server");

      // Consulta SQL para obtener todos los usuarios                             // Callback que se ejecuta cuando termina la consulta
      const selectRequest = new Request("SELECT id, gmail, contra FROM usuario", (err, rowCount) => {
        if (err) {
          console.error("Error en la consulta:", err);
          connection.close();
          reject(err);
          return;
        }
        console.log(`Se encontraron ${rowCount} usuarios para hashear\n`);
      });
       // Evento que se ejecuta por cada fila obtenida
      selectRequest.on("row", (columns) => {
        const user = {};// Objeto temporal para almacenar un usuario
        // Recorre todas las columnas recibidas
        columns.forEach(col => user[col.metadata.colName] = col.value);// Crea propiedades dinámicamente: user.id, user.gmail, user.contra
       // Agrega el usuario al arreglo
        users.push(user);
      });
// Evento que se ejecuta cuando SQL termina de enviar los registros
      selectRequest.on("doneProc", async () => {
        // Contador de usuarios actualizados
        let completed = 0;
        // Recorre todos los usuarios encontrados
        for (const user of users) {
          try {
            // Genera un hash bcrypt para la contraseña actual
            const hashedPassword = await bcrypt.hash(user.contra, 10);
            console.log(`✓ ${user.gmail}`);

            // Consulta SQL para actualizar la contraseña
            const updateRequest = new Request(
              "UPDATE usuario SET contra = @contra WHERE id = @id",
               // Callback que se ejecuta al finalizar el UPDATE
              (err) => {
                if (err) {
                  console.error(`  ✗ Error: ${err}`);
                } else {
                   // Incrementa contador
                  completed++;
                  console.log(`  → Hash almacenado en BD (${completed}/${users.length})`);
                  
                  // Si todos los usuarios fueron procesados
                  if (completed === users.length) {
                    // Cierra conexión
                    connection.close();
                    console.log("\n✓ Todas las contraseñas han sido hasheadas exitosamente!");
                    // Resuelve la promesa
                    resolve();
                  }
                }
              }
            );
            // Parámetro @contra
            // Guarda el hash generado
            updateRequest.addParameter("contra", TYPES.VarChar, hashedPassword);
            // Parámetro @id
            // Identifica qué usuario actualizar
            updateRequest.addParameter("id", TYPES.Int, user.id);
            // Ejecuta el UPDATE
            connection.execSql(updateRequest);
          } catch (bcryptErr) {
            // Si ocurre un error al generar el hash
            console.error(`✗ Error al hashear ${user.gmail}:`, bcryptErr);
            completed++;
          }
        }
      });
      // Ejecuta la consulta SELECT
      connection.execSql(selectRequest);
    });
  });
}
// Ejecuta la función principal
hashAllPasswords()
// Si todo sale correctamente
  .then(() => {
    console.log("\n✓ Proceso completado");
    // Finaliza Node.js indicando éxito
    process.exit(0);
  })
  // Si ocurre un error fatal
  .catch((err) => {
    console.error("Error fatal:", err);
    // Finaliza Node.js indicando error
    process.exit(1);
  });

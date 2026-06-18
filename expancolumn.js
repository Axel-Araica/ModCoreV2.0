import { Connection, Request } from "tedious";
import config from "./conexionSQL.js";

const connection = new Connection(config);

connection.connect((err) => {
  if (err) {
    console.error("Error de conexión:", err);
    return;
  }

  console.log("Conexión exitosa a SQL Server");
  console.log("Expandiendo columna contra a VARCHAR(255)...");

  const sqlRequest = new Request(
    "ALTER TABLE usuario ALTER COLUMN contra VARCHAR(255)",
    (err) => {
      if (err) {
        console.error("Error al alterar tabla:", err);
      } else {
        console.log("✓ Columna expandida exitosamente");
        console.log("\nAhora ejecuta: node hashPasswords.js");
      }
      connection.close();
    }
  );

  connection.execSql(sqlRequest);
});

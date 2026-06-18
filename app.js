import express from "express";// Framework para crear el servidor web
import { Connection, Request, TYPES } from "tedious";// Librerías para conectarse a SQL Server mediante Tedious
import config from "./conexionSQL.js";// Configuración de conexión a SQL Server
import bcrypt from "bcrypt";// Librería para comparar contraseñas cifradas con bcrypt
import cors from "cors";// Permite que el frontend pueda hacer peticiones al backend
// Módulos para trabajar con rutas y archivos
import path from "path";
import { fileURLToPath } from "url";

// CONFIGURACIÓN DEL SERVIDOR
const app = express();// Crea la aplicación Express
app.use(cors());// Habilita CORS para permitir solicitudes desde otros dominios
app.use(express.json());// Permite recibir datos JSON en req.body

// CONFIGURACIÓN DE RUTAS
const __filename = fileURLToPath(import.meta.url);// Obtiene la ruta real del archivo actual
const __dirname = path.dirname(__filename);// Obtiene el directorio donde se encuentra app.js

// Permite servir archivos estáticos, index.html, CSS, JS, etc. desde el mismo directorio de app.js
app.use(express.static(__dirname));

// RUTA PRINCIPAL
// Cuando alguien entra a: http://localhost:4000/ se le envía el archivo index.html
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// LOGIN
app.post("/login", (req, res) => {
  // Obtiene los datos enviados desde el frontend (gmail y contra)
  const { gmail, contra } = req.body;
  console.log("Datos recibidos:", gmail);
  // Crea una conexión SQL
  const connection = new Connection(config);
// Inicia la conexión
  connection.connect();
// Evento que se ejecuta cuando SQL Server responde a la conexión
  connection.on("connect", (err) => {
     // Si ocurre un error de conexión
    if (err) return res.status(500).json({ error: "Error de conexión a la BD" });

    // CONSULTA SQL PARA LOGIN

    // Busca únicamente por gmail
    // La contraseña NO se compara aquí
    const query = `SELECT * FROM usuario WHERE gmail = @gmail`;
    
    // Arreglo temporal para almacenar usuarios encontrados
    const rowsCollected = [];
// Crea la consulta SQL con parámetros para evitar inyección SQL
    const request = new Request(query, async (err, rowCount) => {
      // Error SQL Server
      if (err) {
        connection.close();
        return res.status(500).json({ error: "Error en la consulta" });
      }
      // Si no encontró usuarios con ese gmail
      if (rowCount === 0) {
        connection.close();
        return res.status(401).json({ error: "Credenciales inválidas" });
      }
      
      try {
        // Recorre usuarios encontrados (debería ser máximo 1 por gmail único) y compara la contraseña con bcrypt
        for (const usuario of rowsCollected) {
          //compara la contraseña ingresada (contra) con la contraseña cifrada almacenada en la BD (usuario.contra)
          const passwordMatch = await bcrypt.compare(contra, usuario.contra);
          // Si coincide
          if (passwordMatch) {
            res.json({
              mensaje: "Login exitoso",
              usuario: {
                id: usuario.id_usuario,
                gmail: usuario.gmail,
                rol: usuario.rol
              }
            });
            connection.close();
            return;
          }
        }
        // Ninguna contraseña coincidió
        res.status(401).json({ error: "Credenciales inválidas" });
        connection.close();
      } catch (bcryptErr) {
        console.error("Bcrypt error:", bcryptErr);
        res.status(500).json({ error: "Error al verificar contraseña" });
        connection.close();
      }
    });
     // PARÁMETRO SQL PARA EVITAR INYECCIÓN SQL
    request.addParameter("gmail", TYPES.VarChar, gmail);
    // FILAS OBTENIDAS DE SQL Server
    request.on("row", (columns) => {
        console.log("Fila encontrada, procesando...");
      const usuario = {};
      columns.forEach(col => usuario[col.metadata.colName] = col.value);
      rowsCollected.push(usuario);
    });

    connection.execSql(request);
  });
});

app.post("/register", async (req, res) => {
  const { correo, password } = req.body;

  if (!correo || !password) {
    return res.status(400).json({
      success: false,
      message: "Datos incompletos"
    });
  }

  if (!correo.endsWith("@gmail.com")) {
    return res.status(400).json({
      success: false,
      message: "Solo se permiten cuentas Gmail"
    });
  }

  try {
    const conexion = new Connection(config);

    conexion.on("connect", async (err) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: err.message
        });
      }

      const verificarUsuario = `
        SELECT gmail
        FROM usuario
        WHERE gmail = @correo
      `;

      let existe = false;

      const request = new Request(
        verificarUsuario,
        async (err) => {
          if (err) {
            conexion.close();
            return res.status(500).json({
              success: false,
              message: err.message
            });
          }

          if (existe) {
            conexion.close();
            return res.status(400).json({
              success: false,
              message: "El correo ya está registrado"
            });
          }

          const hash = await bcrypt.hash(password, 10);

          const insertar = `
            INSERT INTO usuario
            (gmail, contra, rol)
            VALUES
            (@correo, @passwordHash, 'usuario')
          `;

          const insertRequest = new Request(
            insertar,
            (err) => {
              conexion.close();

              if (err) {
                return res.status(500).json({
                  success: false,
                  message: err.message
                });
              }

              res.json({
                success: true,
                message: "Usuario registrado correctamente"
              });
            }
          );

          insertRequest.addParameter("correo", TYPES.VarChar, correo);
          insertRequest.addParameter("passwordHash", TYPES.VarChar, hash);

          conexion.execSql(insertRequest);
        }
      );

      request.addParameter("correo", TYPES.VarChar, correo);
      request.on("row", () => {
        existe = true;
      });
      conexion.execSql(request);
    });

    conexion.connect();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// NOTA IMPORTANTE
// Cuando se cree un usuario nuevo:
// const hash = await bcrypt.hash(password,10);
// Debe guardarse el hash
// y NO la contraseña original.


//Inicia en el servidor en el puerto 4000 y muestra un mensaje en la consola indicando que el servidor está corriendo
app.listen(4000, () => console.log("Servidor corriendo en http://localhost:4000"));

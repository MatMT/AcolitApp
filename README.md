# AcolitApp

Aplicación web para repartir de forma equitativa los turnos de los acólitos. Pensada para usarse desde el móvil.

## Instalación

```bash
npm install
npm run dev
```

Otros comandos: `npm run build`, `npm run lint` y `node src/services/verify-algorithm.mjs` (pruebas del reparto).

## Uso

- **Acólitos**: añade a cada persona como mayor o menor, importa la lista o comparte el formulario de registro.
- **Planificar**: elige meses, mayores y menores por misa, genera un borrador y confírmalo.
  Los ajustes no cambian lo ya confirmado; si no coinciden, se puede rehacer desde mañana, sin tocar lo pasado.
- **Calendario**: las misas confirmadas, mes a mes. Desde aquí se añaden misas y se exporta.
- **Resumen**: cuántas veces sirve cada quien.

### Misas especiales

Se pueden añadir misas solemnes o extra en cualquier fecha, en el borrador o en un calendario ya confirmado. Pueden
acolitar todos o solo un equipo. Si ese domingo ya tiene misa, se puede reemplazar o añadir otra. El resto del
calendario no cambia, y quitar la misa lo deja como estaba.

### Cambiar a una persona

Al tocar un nombre se elige quién lo sustituye, con los más indicados primero, o se deja el puesto libre. El turno pasa
de una persona a otra en el historial.

### Exportación

Un mes o un período completo, en dos formatos: **lista** (una fila por misa) o **calendario** (una tarjeta por misa).
Cada persona tiene un color propio, el mismo en todos los calendarios; hay 20 colores antes de que se repitan.

- **Imagen**: se copia al portapapeles para pegarla en un mensaje, se comparte o se descarga.
- **PDF**: igual que la imagen, en tamaño carta.
- **Excel**: siempre en lista, con una hoja por mes.
- **Texto**: para pegar en un mensaje.

Copiar la imagen y compartir dependen del navegador, que exige que la app se abra por `https`.

## Cómo se reparten los turnos

Para cada misa se elige, por este orden, a quien:

1. Ha descansado más días desde su turno más cercano, anterior o posterior
2. No sirve en otra misa del mismo mes
3. Lleva menos turnos acumulados
4. Los empates se resuelven al azar

El historial se calcula a partir de los calendarios confirmados: si se elimina uno, sus turnos dejan de contar.
Quien se incorpora, o cambia de categoría, parte de la media de su grupo para no recibir turnos de más. Las misas en
que sirven todos cuentan como turno, pero no influyen en el reparto. Si falta gente de una categoría, se puede cubrir
con la otra o dejar el puesto libre.

## Acólitos

Cada persona tiene categoría, estado (activo o inactivo), la fecha desde la que sirve y la de su última actualización.
Los inactivos conservan su historial, pero no entran en los repartos nuevos. Al volver, parten de la media de su grupo.

### Formulario de registro

El propio acólito puede llenar sus datos en el dispositivo de quien administra, o en su teléfono con un enlace
(`#registro`). En el segundo caso no se guarda nada en un servidor: el formulario prepara un mensaje con otro enlace
(`#alta?…`) y, al abrirlo, quien administra revisa los datos y los añade.

### Importar una lista

Desde un archivo CSV o pegada desde Excel. Quien ya está en la lista, por nombre, se actualiza.

```csv
Nombre,Apellido,Clasificación,Estado,Sirve desde
Juan,Pérez,Mayor,Activo,2025-03-09
María,González,Menor
```

La clasificación acepta Mayor, Adulto o A, y Menor, Niño, N o M. El estado y la fecha son opcionales. Hay una lista de
prueba en [`ejemplo_acolitos.csv`](./ejemplo_acolitos.csv).

## Color litúrgico

El tema de la app sigue el color litúrgico de hoy, y cada misa muestra el suyo. El blanco se representa en dorado para
que se lea. Se calcula en `src/services/liturgy.js` para cualquier año, según el calendario romano general, con
Epifanía, Ascensión y Corpus Christi en domingo. No incluye fiestas propias de cada diócesis o parroquia.

## Publicación

Al compartir el enlace por WhatsApp o redes se muestran un título, una descripción y una imagen (`index.html` y
`public/og-image.png`). La imagen necesita la dirección pública de la app: Vercel y Netlify la dan solos al compilar; en
otro servicio, indícala con `SITE_URL`:

```bash
SITE_URL=https://tu-dominio.com npm run build
```

## Datos

Todo se guarda en el navegador (`localStorage`), así que cada dispositivo tiene sus propios datos.

Los stores no usan `localStorage` directamente: llaman a `repository` (`src/data/index.js`). Para usar una API, crea un
repositorio con las mismas funciones que `src/data/localRepository.js` y cámbialo en `src/data/index.js`.

## Tecnologías

React 18, Vite, Tailwind CSS, Zustand, Lucide (iconos), jsPDF y ExcelJS.

Desarrollado por Mateo Elías. Soporte: [me.olabsv.com](https://me.olabsv.com)

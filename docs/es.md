# NSW Rural Fire Service

Incidentes del NSW Rural Fire Service cerca de su casa

## Instalación

1. En Gladys, abra **Integraciones** y la tienda de integraciones externas.
2. Busque **NSW Rural Fire Service** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

La integración lee el feed público de incidentes importantes del NSW RFS (nube, sin cuenta ni clave de API). Está pensada para viviendas en **Australia**.

- **Latitud / Longitud**: su casa.
- **Radio (km)**: solo se conservan los incidentes a esta distancia (50 por defecto).
- **Nivel de alerta mínimo**: ignora los incidentes por debajo de _Aviso_, _Watch and Act_ o _Alerta de emergencia_.
- **Intervalo de actualización**: frecuencia de lectura del feed (300 s por defecto, mínimo un minuto).

Use **Probar el feed de NSW RFS** para comprobar la conexión y añada el dispositivo desde la pestaña Descubrimiento.

## Uso

El dispositivo **NSW RFS incidents** tiene tres sensores: número de incidentes cercanos, nivel de alerta máximo (0 ninguno, 1 aviso, 2 watch and act, 3 emergencia) y distancia del incidente más cercano (km, conserva el último valor mientras no haya ninguno cerca).

La primera lectura tras un arranque o un cambio de configuración solo registra los incidentes ya conocidos: no activa nada.

## Escenas y paneles

**Disparadores**

- _Nuevo incidente cercano_: ha aparecido un incidente en el radio. Filtro por nivel de alerta; variables: nombre, nivel, distancia, lugar, tipo, estado, tamaño.
- _Nivel de alerta elevado_: ha subido el nivel de un incidente cercano; mismas variables y el nivel anterior.

**Acción**

- _Actualizar los incidentes_: lee el feed ahora y devuelve el número de incidentes, el nivel de alerta máximo y la distancia más corta (-1 si ninguno).

**Widget** _Incidentes de incendio_: número, distancia más cercana, nivel de alerta máximo, lista de los incidentes más cercanos y botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-nsw-rural-fire-service/issues).

Esta integración no está afiliada al NSW Rural Fire Service. Por su seguridad, siga siempre los canales oficiales (Fires Near Me, 000).

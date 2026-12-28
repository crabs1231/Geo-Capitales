// [nombre, ancho aproximado en grados, [longitud, latitud]...]. Se usa el primer punto que esté a la vista.
const MARES = [
  ['Océano Pacífico', 60, [-130, 5], [-100, -30], [-150, 35], [165, 25], [-84, 3], [-79.5, 4.5]],
  ['Océano Atlántico', 40, [-38, 28], [-18, -22], [-12, 47], [-28, 8]],
  ['Océano Índico', 40, [78, -22], [65, -8], [100, -28], [115, -20]],
  ['Océano Glacial Ártico', 90, [0, 83], [-150, 77]],
  ['Océano Antártico', 90, [20, -58], [-110, -58], [130, -55]],
  ['Mar Caribe', 16, [-75, 15], [-78, 11.8]], ['Golfo de México', 13, [-91, 25]],
  ['Bahía de Hudson', 15, [-85.5, 59.5]], ['Mar de Labrador', 14, [-53, 58]], ['Bahía de Baffin', 18, [-67, 73.5]],
  ['Golfo de Alaska', 16, [-146, 57]], ['Mar de Bering', 18, [-177, 58]],
  ['Mar Mediterráneo', 24, [18, 34.7], [5, 39]], ['Mar Negro', 10, [34.5, 43.3]], ['Mar Caspio', 6, [50.7, 41.5]],
  ['Mar del Norte', 9, [3, 56.5]], ['Mar Báltico', 8, [19.3, 56.6]], ['Mar de Noruega', 18, [1, 67]],
  ['Mar de Groenlandia', 28, [-6, 76]], ['Mar de Barents', 24, [40, 74]], ['Golfo de Vizcaya', 6, [-4.5, 45.3]],
  ['Mar Adriático', 5, [15.8, 43]], ['Mar Egeo', 4, [25, 38.3]], ['Mar Tirreno', 5, [12, 40]], ['Mar Jónico', 5, [18.8, 37.8]],
  ['Golfo de Guinea', 14, [2, 2]], ['Canal de Mozambique', 7, [41, -19]], ['Mar Rojo', 5, [38, 20.5]],
  ['Golfo de Adén', 7, [48, 12.3]], ['Golfo Pérsico', 6, [51.5, 27]], ['Mar Arábigo', 16, [64, 15]],
  ['Golfo de Bengala', 13, [88.5, 14]], ['Mar de Andamán', 6, [96, 11]], ['Golfo de Tailandia', 5, [101.5, 9.5]],
  ['Mar de China Meridional', 13, [114, 14]], ['Mar de China Oriental', 8, [125, 29.5]], ['Mar Amarillo', 6, [123.5, 35.5]],
  ['Mar de Japón', 10, [134.5, 40]], ['Mar de Ojotsk', 14, [149, 54]], ['Mar de Filipinas', 13, [131, 18]],
  ['Mar de Célebes', 8, [122, 3.2]], ['Mar de Java', 9, [111, -5.2]], ['Mar de Banda', 8, [127, -5.5]],
  ['Mar de Timor', 8, [127, -11.3]], ['Mar de Arafura', 10, [135, -9.7]], ['Golfo de Carpentaria', 6, [139.3, -14]],
  ['Mar del Coral', 14, [155, -17]], ['Mar de Tasmania', 14, [161, -38]], ['Gran Bahía Australiana', 15, [131, -35]],
  ['Mar de Kara', 26, [70, 76]], ['Mar de Láptev', 28, [125, 76]], ['Mar de Siberia Oriental', 28, [162, 73]]
];

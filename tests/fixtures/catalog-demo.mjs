// Public catalogue examples for the opt-in, loopback-only workflow fixture.
export const demoOrganizerName = "Circuito Lima";

const categories = [
    { slug: "musica", name: "Música" },
    { slug: "arte-y-cultura", name: "Arte y cultura" },
    { slug: "deportes", name: "Deportes" },
    { slug: "gastronomia", name: "Gastronomía" },
    { slug: "talleres-y-educacion", name: "Talleres y educación" },
    { slug: "negocios-y-tecnologia", name: "Negocios y tecnología" },
    { slug: "comunidad", name: "Comunidad" },
    { slug: "otros", name: "Otros" },
    { slug: "teatro-y-danza", name: "Teatro y danza" },
    { slug: "cine-y-fotografia", name: "Cine y fotografía" },
    { slug: "comedia", name: "Comedia" },
    { slug: "festivales", name: "Festivales" },
    { slug: "fiestas-y-vida-nocturna", name: "Fiestas y vida nocturna" },
    { slug: "ferias-y-exposiciones", name: "Ferias y exposiciones" },
    { slug: "salud-y-bienestar", name: "Salud y bienestar" },
    { slug: "familia-y-ninos", name: "Familia y niños" },
    { slug: "viajes-y-aventura", name: "Viajes y aventura" },
    { slug: "ciencia-y-innovacion", name: "Ciencia e innovación" },
    { slug: "videojuegos-y-esports", name: "Videojuegos y esports" },
    { slug: "moda-y-diseno", name: "Moda y diseño" },
    { slug: "voluntariado-y-causas", name: "Voluntariado y causas" },
];

const venues = [
    "Patio Barranco",
    "Sala Miraflores",
    "Parque de la Costa Verde",
    "Mercado Surquillo",
    "Estudio Pueblo Libre",
    "Aula San Isidro",
    "Casa Magdalena",
    "Espacio Jesús María",
];

const programme = [
    [
        "Sesión acústica en Barranco",
        0,
        4500,
        3,
        "Canciones de autor y un set acústico en un espacio íntimo.",
    ],
    [
        "Pinceles y vino al atardecer",
        1,
        6900,
        2,
        "Una sesión de pintura guiada con materiales incluidos.",
    ],
    [
        "Circuito 5K Costa Verde",
        2,
        3500,
        0,
        "Recorrido recreativo de cinco kilómetros junto al mar.",
    ],
    [
        "Cocina criolla de mercado",
        3,
        8500,
        1,
        "Prepara un menú criollo con ingredientes de temporada.",
    ],
    [
        "Cerámica a mano para principiantes",
        4,
        7800,
        1,
        "Aprende a modelar una pieza utilitaria con arcilla.",
    ],
    [
        "Encuentro de producto digital",
        5,
        0,
        0,
        "Conversaciones sobre investigación, diseño y tecnología.",
    ],
    [
        "Intercambio de plantas",
        6,
        0,
        4,
        "Trae un esqueje y conoce a otros aficionados a la jardinería.",
    ],
    ["Misterio en la casa antigua", 7, 5500, 3, "Una partida colaborativa de pistas y acertijos."],
    [
        "Jazz en el patio",
        0,
        6500,
        3,
        "Una noche de standards y arreglos originales en formato trío.",
    ],
    [
        "Historias cortas en escena",
        1,
        4200,
        3,
        "Tres escenas breves de creación escénica independiente.",
    ],
    ["Yoga frente al mar", 2, 0, 0, "Práctica suave al aire libre para todos los niveles."],
    [
        "Mesa de cafés peruanos",
        3,
        5800,
        0,
        "Degusta cafés de distintas regiones y compara sus perfiles.",
    ],
    [
        "Taller de arreglos florales",
        4,
        7400,
        4,
        "Diseña un arreglo de estación y llévatelo a casa.",
    ],
    [
        "Charlas de diseño accesible",
        5,
        0,
        0,
        "Ejemplos y herramientas para mejorar la accesibilidad digital.",
    ],
    ["Club de lectura de barrio", 6, 0, 0, "Una conversación mensual sobre narrativa breve."],
    [
        "Noche de juegos de mesa",
        7,
        2800,
        3,
        "Mesas abiertas con juegos para distintos niveles de experiencia.",
    ],
    [
        "Vinilos y música al atardecer",
        0,
        3200,
        3,
        "Selección en vinilo con soul, funk y música latinoamericana.",
    ],
    [
        "Ruta de ilustración urbana",
        1,
        3600,
        2,
        "Recorrido a pie con ejercicios de dibujo y observación.",
    ],
    [
        "Entrenamiento funcional en grupo",
        2,
        2500,
        0,
        "Una sesión guiada de movilidad, fuerza y coordinación.",
    ],
    [
        "Cata de chocolate peruano",
        3,
        4900,
        0,
        "Prueba cacao de distintos orígenes en una cata guiada.",
    ],
    [
        "Laboratorio de cerámica y color",
        4,
        8800,
        1,
        "Experimenta con texturas y acabados sobre cerámica.",
    ],
    [
        "Prototipos en una tarde",
        5,
        5400,
        0,
        "Transforma una idea en un prototipo de baja fidelidad.",
    ],
    [
        "Feria de intercambio creativo",
        6,
        0,
        4,
        "Un espacio de intercambio para proyectos, oficios y materiales.",
    ],
    [
        "Trivia limeña por equipos",
        7,
        2200,
        3,
        "Una noche de preguntas sobre cultura, calles y gastronomía de Lima.",
    ],
];

export const demoCategories = categories;

const limaDateFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});

export function demoLimaDate(date) {
    return limaDateFormatter.format(date);
}

function eventStart(now, offset) {
    const date = new Date(demoLimaDate(now) + "T19:00:00-05:00");
    date.setUTCDate(date.getUTCDate() + offset);
    return date;
}

export function createCatalogDemo(now = new Date()) {
    return programme.map(([title, categoryIndex, priceCents, image, description], index) => {
        const start = eventStart(now, 3 + index * 2);
        const startsAt = start.toISOString();
        const endsAt = new Date(start.getTime() + 2 * 60 * 60 * 1000).toISOString();

        return {
            id: 100 + index,
            slug:
                "demo-" +
                title
                    .normalize("NFD")
                    .replace(/\p{Diacritic}/gu, "")
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-"),
            title,
            description: description + " Evento de demostración de Meevent.",
            category: categories[categoryIndex],
            venueName: venues[categoryIndex],
            bannerUrl: image ? "/events/event_" + image + ".png" : null,
            startsAt,
            endsAt,
            priceCents,
        };
    });
}

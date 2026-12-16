/* Generado desde el panel admin (Publicar precios). No editar a mano. */
window.FERAX_PRICING = {
  "version": 5,
  "mode": "dollars",
  "brand": {
    "name": "Ferax Studio",
    "owner": "Fernando Alfaro",
    "whatsapp": "50379051536",
    "email": "luisalfaro0110@gmail.com"
  },
  "confirm": {
    "note": "Este presupuesto es una estimación: un administrador lo revisa y lo confirma contigo antes de agendar. Si tienes cualquier duda, escríbeme directamente.",
    "name": "Fernando Alfaro",
    "phone": "50379051536",
    "email": "luisalfaro0110@gmail.com"
  },
  "hourlyRate": 1,
  "ivaRate": 0.13,
  "minimumProject": 200,
  "roundTo": 5,
  "rangeLowPct": 0.08,
  "rangeHighPct": 0.15,
  "reviewExtraPct": 0.15,
  "validityDays": 15,
  "quoteWebhook": "https://script.google.com/macros/s/AKfycbwEkFeCNB9qq_P5xtDOPjy1hwG9ly7rQ5xQnxiTSFUd1MwN7Bj2Ex9Gs665Tp_pMB2JHw/exec",
  "includes": [
    "Planificación y dirección creativa de la sesión",
    "Montaje de iluminación profesional",
    "Selección de las mejores fotografías",
    "Edición y retoque profesional",
    "Comunicación directa durante todo el proyecto"
  ],
  "notes": [
    "Esta es una pre-cotización informativa. El precio final se confirma después de revisar los detalles del proyecto.",
    "Los precios se muestran antes de IVA; el IVA (13%) se detalla aparte.",
    "Honorarios de modelos, alquiler de espacios o utilería especial no están incluidos, salvo que se indique."
  ],
  "services": [
    {
      "id": "gastronomia",
      "label": "Gastronomía",
      "short": "Platillos, menús y restaurantes",
      "unitLabel": "platillos",
      "img": "dist/assets/quote/svc-gastronomia.jpg",
      "focusLabel": "¿Cuál es el enfoque de tu negocio?",
      "focus": [
        "Restaurante",
        "Cafetería o brunch",
        "Panadería, pastelería y repostería",
        "Comida rápida o delivery",
        "Food truck o comida callejera",
        "Bar, coctelería o cervecería",
        "Hotel, catering o banquetes",
        "Marca de alimentos o empacados",
        "Otro"
      ],
      "multiStyle": true,
      "stylingLabel": "Food styling",
      "stylingDesc": "Preparamos y acomodamos cada platillo para la cámara: props, vapor, brillo y texturas. Si el negocio ya prepara los platos para la foto, no es necesario.",
      "stylingNote": "Una persona especializada prepara y monta la comida para la cámara. Suma $200 o más, según el proyecto.",
      "stylingMin": 200,
      "stylingBase": 15,
      "stylingPerUnit": 6,
      "preHours": 30,
      "shootBase": 30,
      "shootPerUnit": 13.5,
      "photosPerUnit": 2.5,
      "editMin": 300,
      "deliveryHours": 22.5,
      "quantities": [
        {
          "id": "q1",
          "label": "1 a 3 platillos",
          "units": 2,
          "sessionH": 2,
          "stylingH": 1
        },
        {
          "id": "q2",
          "label": "4 a 8 platillos",
          "units": 6,
          "sessionH": 3.5,
          "stylingH": 1.5
        },
        {
          "id": "q3",
          "label": "9 a 15 platillos",
          "units": 12,
          "sessionH": 6.5,
          "stylingH": 3
        },
        {
          "id": "q4",
          "label": "16 a 30 platillos",
          "units": 23,
          "sessionH": 11.5,
          "stylingH": 5
        },
        {
          "id": "q5",
          "label": "Más de 30 (menú completo)",
          "units": 40,
          "review": true,
          "sessionH": 19,
          "stylingH": 8.5
        }
      ],
      "styles": [
        {
          "id": "ecommerce",
          "label": "E-commerce · fondo blanco",
          "desc": "Lienzo blanco puro (#FFFFFF). El producto solo, sin distracciones: para tienda en línea, web, apps de delivery y catálogos. Precio por producto, más bajo según el volumen.",
          "unitPrices": [
            {
              "upTo": 10,
              "price": 15
            },
            {
              "upTo": 30,
              "price": 13
            },
            {
              "upTo": 60,
              "price": 12
            },
            {
              "upTo": 0,
              "price": 10
            }
          ],
          "photosPerUnit": 1,
          "sessionPerUnit": 0.25,
          "mult": 0.9,
          "img": "dist/assets/quote/gastro-ecommerce.jpg"
        },
        {
          "id": "stilllife",
          "label": "Still life (bodegón)",
          "desc": "Composiciones armadas: colores, superficies, props y dirección de arte. Para campañas, portadas y redes.",
          "mult": 1.35,
          "img": "dist/assets/quote/gastro-stilllife.jpg"
        },
        {
          "id": "lifestyle",
          "label": "Lifestyle",
          "desc": "El producto en un entorno real: una mesa servida, manos, un espacio. Ayuda a imaginarlo en uso. Es lo más común.",
          "mult": 1.5,
          "tag": "Más común",
          "img": "dist/assets/quote/gastro-lifestyle.jpg"
        }
      ]
    },
    {
      "id": "bebidas",
      "label": "Bebidas",
      "short": "Cócteles, café y marcas de bebida",
      "unitLabel": "bebidas",
      "img": "dist/assets/quote/svc-bebidas.jpg",
      "focusLabel": "¿Qué tipo de bebidas?",
      "focus": [
        "Coctelería y bar",
        "Café y té",
        "Jugos y batidos",
        "Marca de bebida embotellada",
        "Otro"
      ],
      "multiStyle": true,
      "stylingLabel": "Estilismo de bebida",
      "stylingDesc": "Hielo, garnish, salpicaduras y el momento exacto en que la bebida se ve mejor.",
      "stylingBase": 15,
      "stylingPerUnit": 4.5,
      "preHours": 30,
      "shootBase": 30,
      "shootPerUnit": 12,
      "photosPerUnit": 2,
      "editMin": 300,
      "deliveryHours": 22.5,
      "quantities": [
        {
          "id": "q1",
          "label": "1 a 3 bebidas",
          "units": 2,
          "sessionH": 2,
          "stylingH": 1
        },
        {
          "id": "q2",
          "label": "4 a 8 bebidas",
          "units": 6,
          "sessionH": 3.5,
          "stylingH": 1.5
        },
        {
          "id": "q3",
          "label": "9 a 15 bebidas",
          "units": 12,
          "sessionH": 6,
          "stylingH": 2.5
        },
        {
          "id": "q4",
          "label": "Más de 15 bebidas",
          "units": 20,
          "review": true,
          "sessionH": 9,
          "stylingH": 3.5
        }
      ],
      "styles": [
        {
          "id": "ecommerce",
          "label": "E-commerce · fondo blanco",
          "desc": "Lienzo blanco puro (#FFFFFF). El producto solo, sin distracciones: para tienda en línea, web, apps de delivery y catálogos. Precio por producto, más bajo según el volumen.",
          "unitPrices": [
            {
              "upTo": 10,
              "price": 15
            },
            {
              "upTo": 30,
              "price": 13
            },
            {
              "upTo": 60,
              "price": 12
            },
            {
              "upTo": 0,
              "price": 10
            }
          ],
          "photosPerUnit": 1,
          "sessionPerUnit": 0.25,
          "mult": 0.9,
          "img": "dist/assets/quote/beb-ecommerce.jpg"
        },
        {
          "id": "stilllife",
          "label": "Still life (bodegón)",
          "desc": "Composiciones armadas: colores, superficies, props y dirección de arte. Para campañas, portadas y redes.",
          "mult": 1.35,
          "img": "dist/assets/quote/beb-stilllife.jpg"
        },
        {
          "id": "lifestyle",
          "label": "Lifestyle",
          "desc": "El producto en un entorno real: una mesa servida, manos, un espacio. Ayuda a imaginarlo en uso. Es lo más común.",
          "mult": 1.5,
          "tag": "Más común",
          "img": "dist/assets/quote/beb-lifestyle.jpg"
        }
      ]
    },
    {
      "id": "producto",
      "label": "Producto",
      "short": "Catálogo, e-commerce y campañas",
      "unitLabel": "productos",
      "img": "dist/assets/quote/svc-producto.jpg",
      "focusLabel": "¿Qué tipo de producto es?",
      "focus": [
        "Alimentos y empaques (chocolates, snacks, envases)",
        "Joyería y accesorios",
        "Ropa y moda",
        "Hogar y decoración",
        "Electrónicos",
        "Belleza y cuidado personal",
        "Regalos y detalles",
        "Otro"
      ],
      "multiStyle": true,
      "stylingLabel": "Estilismo y props",
      "stylingDesc": "Seleccionamos fondos, superficies y accesorios que acompañen al producto y refuercen tu marca.",
      "stylingBase": 15,
      "stylingPerUnit": 3,
      "preHours": 30,
      "shootBase": 30,
      "shootPerUnit": 10.5,
      "photosPerUnit": 3,
      "editMin": 240,
      "deliveryHours": 22.5,
      "quantities": [
        {
          "id": "q1",
          "label": "1 a 5 productos",
          "units": 3,
          "sessionH": 2,
          "stylingH": 1
        },
        {
          "id": "q2",
          "label": "6 a 15 productos",
          "units": 10,
          "sessionH": 4.5,
          "stylingH": 1.5
        },
        {
          "id": "q3",
          "label": "16 a 30 productos",
          "units": 23,
          "sessionH": 9,
          "stylingH": 3
        },
        {
          "id": "q4",
          "label": "31 a 60 productos",
          "units": 45,
          "sessionH": 17,
          "stylingH": 5
        },
        {
          "id": "q5",
          "label": "Más de 60 (catálogo grande)",
          "units": 80,
          "review": true,
          "sessionH": 29,
          "stylingH": 8.5
        }
      ],
      "styles": [
        {
          "id": "ecommerce",
          "label": "E-commerce · fondo blanco",
          "desc": "Lienzo blanco puro (#FFFFFF). El producto solo, sin distracciones: para tienda en línea, web, apps de delivery y catálogos. Precio por producto, más bajo según el volumen.",
          "unitPrices": [
            {
              "upTo": 10,
              "price": 15
            },
            {
              "upTo": 30,
              "price": 13
            },
            {
              "upTo": 60,
              "price": 12
            },
            {
              "upTo": 0,
              "price": 10
            }
          ],
          "photosPerUnit": 1,
          "sessionPerUnit": 0.25,
          "mult": 0.85,
          "img": "dist/assets/quote/prod-ecommerce.jpg"
        },
        {
          "id": "stilllife",
          "label": "Still life (bodegón)",
          "desc": "Composiciones armadas: colores, superficies, props y dirección de arte. Para campañas, portadas y redes.",
          "mult": 1.4,
          "img": "dist/assets/quote/prod-stilllife.jpg"
        },
        {
          "id": "lifestyle",
          "label": "Lifestyle",
          "desc": "El producto en un entorno real: una mesa servida, manos, un espacio. Ayuda a imaginarlo en uso. Es lo más común.",
          "mult": 1.5,
          "tag": "Más común",
          "img": "dist/assets/quote/prod-lifestyle.jpg"
        }
      ]
    },
    {
      "id": "retrato",
      "label": "Retrato",
      "short": "Perfiles, marca personal y equipos",
      "unitLabel": "personas",
      "img": "dist/assets/quote/svc-retrato.jpg",
      "focusLabel": "¿Para qué son los retratos?",
      "focus": [
        "Marca personal o emprendimiento",
        "Perfil profesional (LinkedIn, web)",
        "Equipo de trabajo",
        "Otro"
      ],
      "multiStyle": false,
      "preHours": 15,
      "shootBase": 22.5,
      "shootPerUnit": 18,
      "photosPerUnit": 8,
      "editMin": 360,
      "deliveryHours": 15,
      "quantities": [
        {
          "id": "q1",
          "label": "1 persona",
          "units": 1,
          "sessionH": 1.5,
          "stylingH": 0
        },
        {
          "id": "q2",
          "label": "2 a 3 personas",
          "units": 2.5,
          "sessionH": 2.5,
          "stylingH": 0
        },
        {
          "id": "q3",
          "label": "4 a 6 personas",
          "units": 5,
          "sessionH": 4,
          "stylingH": 0
        },
        {
          "id": "q4",
          "label": "7 a 12 personas (equipo)",
          "units": 9.5,
          "sessionH": 6.5,
          "stylingH": 0
        },
        {
          "id": "q5",
          "label": "Más de 12 personas",
          "units": 16,
          "review": true,
          "sessionH": 10.5,
          "stylingH": 0
        }
      ],
      "styles": [
        {
          "id": "perfil",
          "label": "Perfil profesional",
          "desc": "Fondo limpio y luz cuidada. Ideal para LinkedIn, web y presentaciones.",
          "mult": 0.9,
          "img": "dist/assets/quote/ret-perfil.jpg"
        },
        {
          "id": "marca",
          "label": "Marca personal",
          "desc": "Ambientado, con varios looks y espacios. Para que tu imagen cuente quién eres.",
          "mult": 1.3,
          "img": "dist/assets/quote/ret-marca.jpg"
        },
        {
          "id": "equipo",
          "label": "Equipo corporativo",
          "desc": "Retratos individuales y foto grupal con el mismo estilo.",
          "mult": 1.1,
          "img": "dist/assets/quote/ret-equipo.jpg"
        }
      ],
      "stylingBase": 0,
      "stylingPerUnit": 0
    },
    {
      "id": "inmobiliaria",
      "label": "Inmobiliaria",
      "short": "Apartamentos, Airbnb y arquitectura",
      "unitLabel": "ambientes",
      "img": "dist/assets/quote/svc-inmobiliaria.jpg",
      "focusLabel": "¿Qué tipo de propiedad es?",
      "focus": [
        "Apartamento o Airbnb",
        "Casa",
        "Local comercial u oficina",
        "Proyecto residencial",
        "Otro"
      ],
      "multiStyle": false,
      "preHours": 15,
      "shootBase": 22.5,
      "shootPerUnit": 12,
      "photosPerUnit": 2,
      "editMin": 240,
      "deliveryHours": 15,
      "quantities": [
        {
          "id": "q1",
          "label": "Hasta 6 ambientes",
          "units": 5,
          "sessionH": 3,
          "stylingH": 0
        },
        {
          "id": "q2",
          "label": "7 a 12 ambientes",
          "units": 10,
          "sessionH": 5,
          "stylingH": 0
        },
        {
          "id": "q3",
          "label": "13 a 20 ambientes",
          "units": 16,
          "sessionH": 7,
          "stylingH": 0
        },
        {
          "id": "q4",
          "label": "Más de 20 (proyecto grande)",
          "units": 28,
          "review": true,
          "sessionH": 12,
          "stylingH": 0
        }
      ],
      "styles": [
        {
          "id": "apto",
          "label": "Apartamento o Airbnb",
          "desc": "Espacios compactos: ponemos el foco en amplitud, luz y detalles que enamoran.",
          "mult": 1,
          "img": "dist/assets/quote/inm-apto.jpg"
        },
        {
          "id": "casa",
          "label": "Casa o local comercial",
          "desc": "Espacios amplios, con más tomas por ambiente.",
          "mult": 1.25,
          "img": "dist/assets/quote/inm-casa.jpg"
        },
        {
          "id": "arq",
          "label": "Interiores + exteriores",
          "desc": "Fachada, áreas comunes y arquitectura del proyecto.",
          "mult": 1.5,
          "img": "dist/assets/quote/inm-arq.jpg"
        }
      ],
      "stylingBase": 0,
      "stylingPerUnit": 0
    },
    {
      "id": "eventos",
      "label": "Eventos",
      "short": "Lanzamientos, inauguraciones, corporativos y sociales",
      "unitLabel": "horas de cobertura",
      "qtyLabel": "¿Cuántas horas de cobertura?",
      "deliverText": "Cobertura fotográfica del evento: {qty}",
      "img": "dist/assets/quote/svc-eventos.jpg",
      "focusLabel": "¿Qué tipo de evento es?",
      "focusGroups": [
        {
          "id": "corp",
          "label": "Corporativo o de marca",
          "desc": "Conferencias, lanzamientos, inauguraciones y eventos de empresa",
          "items": [
            "Conferencia o congreso",
            "Lanzamiento de producto",
            "Inauguración",
            "Fiesta o celebración de empresa",
            "Activación de marca",
            "Feria o exposición",
            "Otro"
          ]
        },
        {
          "id": "social",
          "label": "Social o personal",
          "desc": "Bodas, XV años, baby shower, cumpleaños y celebraciones familiares",
          "items": [
            "Boda",
            "Boda civil",
            "Pedida de mano o propuesta",
            "XV años",
            "Cumpleaños",
            "Baby shower",
            "Gender reveal",
            "Bautizo o primera comunión",
            "Graduación",
            "Aniversario",
            "Despedida de soltera o soltero",
            "Otro"
          ]
        }
      ],
      "focus": [
        "Conferencia o congreso",
        "Lanzamiento de producto",
        "Inauguración",
        "Fiesta o celebración de empresa",
        "Activación de marca",
        "Feria o exposición",
        "Boda",
        "Boda civil",
        "Pedida de mano o propuesta",
        "XV años",
        "Cumpleaños",
        "Baby shower",
        "Gender reveal",
        "Bautizo o primera comunión",
        "Graduación",
        "Aniversario",
        "Despedida de soltera o soltero",
        "Otro"
      ],
      "fixedPhotos": true,
      "noUsage": true,
      "photoNote": "Te entregamos una selección editada de las mejores fotos. La cantidad final queda establecida en el contrato.",
      "multiStyle": false,
      "minimum": 100,
      "preHours": 15,
      "shootBase": 0,
      "shootPerUnit": 30,
      "photosPerUnit": 25,
      "editMin": 60,
      "deliveryHours": 15,
      "quantities": [
        {
          "id": "e1",
          "label": "1 hora",
          "units": 1,
          "sessionH": 1,
          "stylingH": 0
        },
        {
          "id": "e2",
          "label": "2 horas",
          "units": 2,
          "sessionH": 2,
          "stylingH": 0
        },
        {
          "id": "e3",
          "label": "3 a 4 horas",
          "units": 3.5,
          "sessionH": 3.5,
          "stylingH": 0
        },
        {
          "id": "e4",
          "label": "Jornada (5 a 8 horas)",
          "units": 6.5,
          "sessionH": 6.5,
          "stylingH": 0
        },
        {
          "id": "e5",
          "label": "Más de 8 horas o varios días",
          "units": 10,
          "review": true,
          "sessionH": 10,
          "stylingH": 0
        }
      ],
      "styles": [
        {
          "id": "cobertura",
          "label": "Cobertura",
          "desc": "Momentos, ambiente, invitados y detalles.",
          "mult": 1
        }
      ],
      "stylingBase": 0,
      "stylingPerUnit": 0
    },
    {
      "id": "otro",
      "label": "Otro proyecto",
      "short": "Algo distinto: lo armamos a medida",
      "unitLabel": "horas de producción",
      "qtyLabel": "¿Cuánto tiempo de producción calculas?",
      "img": "dist/assets/quote/svc-otro.jpg",
      "focusLabel": "Cuéntanos qué tienes en mente",
      "focusText": true,
      "focus": [],
      "multiStyle": false,
      "preHours": 30,
      "shootBase": 15,
      "shootPerUnit": 30,
      "photosPerUnit": 4,
      "editMin": 300,
      "deliveryHours": 30,
      "quantities": [
        {
          "id": "q1",
          "label": "Media jornada (≈ 4 h)",
          "units": 4,
          "sessionH": 4.5,
          "stylingH": 0
        },
        {
          "id": "q2",
          "label": "Jornada completa (≈ 8 h)",
          "units": 8,
          "sessionH": 8.5,
          "stylingH": 0
        },
        {
          "id": "q3",
          "label": "Más de una jornada",
          "units": 16,
          "review": true,
          "sessionH": 16.5,
          "stylingH": 0
        }
      ],
      "styles": [
        {
          "id": "medida",
          "label": "A medida",
          "desc": "Lo definimos juntos.",
          "mult": 1
        }
      ],
      "stylingBase": 0,
      "stylingPerUnit": 0
    }
  ],
  "videoTypes": [
    {
      "id": "reel",
      "label": "Videos de contenido",
      "desc": "Reels y TikToks dinámicos, rápidos y listos para redes. Con teléfono o con cámara profesional.",
      "spec": "hasta 45 segundos cada uno",
      "img": "dist/assets/quote/video-reel.jpg",
      "price": 35.2,
      "sessionPerClip": 0.25,
      "camPrice": 45,
      "camSession": 0.35,
      "quantities": [
        {
          "id": "v1",
          "label": "1 video",
          "n": 1,
          "sessionH": 0
        },
        {
          "id": "v2",
          "label": "2 a 3 videos",
          "n": 2.5,
          "sessionH": 0
        },
        {
          "id": "v3",
          "label": "4 a 6 videos",
          "n": 5,
          "sessionH": 0
        },
        {
          "id": "v4",
          "label": "Más de 6 videos",
          "n": 9,
          "review": true,
          "sessionH": 0
        }
      ],
      "baseHours": 0,
      "perClipHours": 0
    },
    {
      "id": "corp",
      "label": "Video profesional",
      "desc": "Producción completa con cámara, lentes, iluminación y audio profesional. Para proyectos corporativos o que necesitan más seriedad.",
      "spec": "duración y estilo según el proyecto",
      "img": "dist/assets/video/corporativo/xplori.jpg",
      "price": 50,
      "sessionPerClip": 0.5,
      "quantities": [
        {
          "id": "c1",
          "label": "1 video",
          "n": 1,
          "sessionH": 0
        },
        {
          "id": "c2",
          "label": "2 a 3 videos",
          "n": 2.5,
          "sessionH": 0
        },
        {
          "id": "c3",
          "label": "4 a 6 videos",
          "n": 5,
          "sessionH": 0
        },
        {
          "id": "c4",
          "label": "Más de 6 videos",
          "n": 9,
          "review": true,
          "sessionH": 0
        }
      ],
      "baseHours": 0,
      "perClipHours": 0
    },
    {
      "id": "stopmotion",
      "label": "Stop motion",
      "desc": "Animación cuadro por cuadro: el producto se mueve, se arma o aparece solo. Ideal para lanzamientos y redes.",
      "spec": "animación cuadro por cuadro, hasta 15 segundos cada uno",
      "img": "dist/assets/quote/video-stop.jpg",
      "notFor": [
        "eventos"
      ],
      "price": 50,
      "sessionPerClip": 1,
      "quantities": [
        {
          "id": "s1",
          "label": "1 video",
          "n": 1,
          "sessionH": 0
        },
        {
          "id": "s2",
          "label": "2 a 3 videos",
          "n": 2.5,
          "sessionH": 0
        },
        {
          "id": "s3",
          "label": "Más de 3 videos",
          "n": 5,
          "review": true,
          "sessionH": 0
        }
      ],
      "baseHours": 0,
      "perClipHours": 0
    }
  ],
  "photoLevels": [
    {
      "id": "estandar",
      "label": "Estándar",
      "desc": "Las mejores tomas de cada pieza, sin repetir",
      "mult": 1,
      "default": true
    },
    {
      "id": "amplia",
      "label": "Amplia",
      "desc": "Más variedad de tomas y opciones por pieza",
      "mult": 1.4
    }
  ],
  "editLevels": [
    {
      "id": "estandar",
      "label": "Profesional",
      "desc": "Color, limpieza y retoque detallado en todas las fotos",
      "mult": 1,
      "default": true
    }
  ],
  "usages": [
    {
      "id": "redes",
      "label": "Redes sociales",
      "desc": "Instagram, TikTok, Facebook y pauta en redes",
      "pct": 0,
      "default": true
    },
    {
      "id": "catalogo",
      "label": "Catálogo, menú o web",
      "desc": "Menú, tienda en línea, sitio web, delivery",
      "pct": 0
    },
    {
      "id": "gran-formato",
      "label": "Publicidad de gran formato",
      "desc": "Vallas, mupis, empaques y medios masivos",
      "pct": 0.25
    }
  ],
  "locations": [
    {
      "id": "san-salvador",
      "label": "Vamos a tu local o espacio",
      "desc": "San Salvador y alrededores",
      "hours": 45,
      "default": true,
      "eventLabel": "En San Salvador o alrededores",
      "eventDesc": "Vamos al lugar del evento"
    },
    {
      "id": "otro-depto",
      "label": "Vamos fuera de San Salvador",
      "desc": "Otros municipios o departamentos, hasta ~1 hora de viaje",
      "hours": 105,
      "eventLabel": "Fuera de San Salvador",
      "eventDesc": "Otros municipios o departamentos, hasta ~1 hora de viaje"
    },
    {
      "id": "lejos",
      "label": "Lejos o varias locaciones",
      "desc": "Lo revisamos y confirmamos",
      "hours": 180,
      "review": true,
      "eventLabel": "En varios lugares o muy lejos",
      "eventDesc": "Por ejemplo, ceremonia y recepción en lugares distintos"
    },
    {
      "id": "estudio",
      "label": "Nos envían los productos",
      "desc": "Fotografiamos en estudio; ustedes los traen o coordinamos la entrega",
      "hours": 22.5,
      "only": [
        "producto",
        "bebidas"
      ]
    }
  ],
  "urgencies": [
    {
      "id": "normal",
      "label": "Normal",
      "desc": "5 a 7 días hábiles",
      "days": "5 a 7 días hábiles",
      "pct": 0,
      "default": true
    },
    {
      "id": "rapida",
      "label": "Rápida",
      "desc": "2 a 3 días hábiles",
      "days": "2 a 3 días hábiles",
      "pct": 0.2
    },
    {
      "id": "urgente",
      "label": "Urgente",
      "desc": "24 a 48 horas",
      "days": "24 a 48 horas",
      "pct": 0.4,
      "review": true
    }
  ],
  "extras": [
    {
      "id": "lugar",
      "label": "Fotos del lugar y contenido complementario",
      "desc": "Ambiente, fachada, equipo y detalles para acompañar las fotos principales",
      "hours": 30,
      "notFor": [
        "eventos"
      ]
    },
    {
      "id": "todas",
      "label": "Todas las fotos que se tomaron",
      "desc": "Además de la selección editada, te entregamos todas las fotos de la cobertura con corrección básica de color (sin retoque detallado)",
      "hours": 30,
      "only": [
        "eventos"
      ]
    },
    {
      "id": "modelos",
      "label": "Modelos o talento",
      "desc": "Casting y coordinación. Honorarios de $50 a $100 por jornada cada uno, según el perfil",
      "price": 50,
      "priceNote": "de $50 a $100 por jornada cada uno, según el perfil",
      "perUnit": true,
      "unitLabel": "modelos",
      "hours": 0
    }
  ],
  "businessTypes": [
    "Emprendedor",
    "Micro empresa",
    "Mediana empresa",
    "Gran empresa",
    "Agencia"
  ],
  "howFound": [
    "TikTok",
    "Instagram",
    "Recomendación",
    "Google",
    "Otro"
  ],
  "process": [
    {
      "label": "Contacto",
      "text": "Nos escribes o completas este formulario para contarnos qué necesitas."
    },
    {
      "label": "Cotización",
      "text": "Revisamos tu proyecto y te enviamos la propuesta formal con precio confirmado."
    },
    {
      "label": "Preproducción",
      "text": "Definimos concepto, estética, locación y colores para que todo esté listo."
    },
    {
      "label": "Producción",
      "text": "Día de sesión: iluminación, fotos y video, con avances en vivo."
    },
    {
      "label": "Entrega",
      "text": "Editamos, seleccionamos lo mejor y te entregamos todo en alta resolución."
    }
  ]
};
